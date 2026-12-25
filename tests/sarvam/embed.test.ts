import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { createWorld, type World } from "../helpers/world";
import { asDocument, asQuery, embed } from "@/lib/sarvam/embed";

let world: World;
let familyId: string;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  familyId = (await world.db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Test', 'AAAA') returning id")).rows[0]!.id;
});

const sent = () => world.sarvam.calls.filter((c) => c.path === "/v2/embeddings");
const usage = async () => (await world.db.query<Record<string, string>>("select * from usage_log")).rows;
const similarity = (a: number[], b: number[]) => a.reduce((sum, x, i) => sum + x * b[i]!, 0);
const vector = (at: number) => Array.from({ length: 768 }, (_, i) => (i === at ? 1 : 0));

describe("embedding text", () => {
  it("adds the prefixes that EmbeddingGemma needs", () => {
    expect(asDocument("Hello")).toBe("title: none | text: Hello");
    expect(asQuery("Hello?")).toBe("task: search result | query: Hello?");
  });

  it("asks once for all the texts, and texts that share words come out alike", async () => {
    const [train, wedding, pickle] = await embed(
      [asDocument("The wedding train to Jaipur."), asQuery("Which wedding train?"), asDocument("Mango pickle.")], familyId);
    expect(sent()).toHaveLength(1);
    expect(sent()[0]!.body).toMatchObject({ model: "embeddinggemma-2" });
    expect(train).toHaveLength(768);
    expect(similarity(train!, wedding!)).toBeGreaterThan(similarity(pickle!, wedding!));
  });

  it("puts the vectors in the order of the texts", async () => {
    world.sarvam.override = () => ({
      body: { data: [{ index: 1, embedding: vector(1) }, { index: 0, embedding: vector(0) }], usage: { total_tokens: 8 } },
    });
    expect(await embed(["a", "b"], familyId)).toEqual([vector(0), vector(1)]);
  });

  it("logs the tokens it read", async () => {
    world.sarvam.override = () => ({ body: { data: [{ index: 0, embedding: vector(0) }], usage: { total_tokens: 500 } } });
    await embed(["a"], familyId);
    const [row] = await usage();
    expect(row).toMatchObject({ product: "embed", family_id: familyId });
    expect(Number(row!.units)).toBe(500);
    expect(Number(row!.estimated_credits)).toBeCloseTo(0.001, 6);
  });

  it("does nothing for no texts", async () => {
    expect(await embed([], familyId)).toEqual([]);
    expect(sent()).toHaveLength(0);
  });

  it("goes where SARVAM_BASE_URL says, with the key", async () => {
    vi.stubEnv("SARVAM_BASE_URL", "https://sarvam.test");
    world.hosts.set("sarvam.test", (request) => world.sarvam.handle(request));
    expect(await embed(["a text"], familyId)).toHaveLength(1);
    expect(sent()).toHaveLength(1);
  });

  it("tries again after a busy answer", async () => {
    let failures = 1;
    world.sarvam.override = () => (failures-- > 0 ? sarvamError(503, "model_overloaded", { "retry-after": "0.01" }) : undefined);
    expect(await embed(["a text"], familyId)).toHaveLength(1);
    expect(sent()).toHaveLength(2);
  });

  it.each([
    [402, "insufficient_quota_error", "no_credits"],
    [403, "invalid_api_key_error", "auth"],
    [400, "invalid_request_error", "bad_request"],
  ])("reports %i %s like every other Sarvam call", async (status, code, kind) => {
    world.sarvam.override = () => sarvamError(status, code);
    await expect(embed(["a"], familyId)).rejects.toMatchObject({ name: "SarvamError", kind });
    expect(sent()).toHaveLength(1);
  });

  it.each<[string, unknown]>([
    ["has too few vectors", { data: [] }],
    ["has a short vector", { data: [{ index: 0, embedding: [1, 0] }] }],
    ["is something else", "no"],
  ])("refuses a reply that %s", async (_, body) => {
    world.sarvam.override = () => ({ body });
    await expect(embed(["a"], familyId)).rejects.toMatchObject({ name: "SarvamError", kind: "unavailable" });
  });

  it("does not call once today's credits are used", async () => {
    vi.stubEnv("DAILY_CREDIT_LIMIT", "1");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 2)");
    await expect(embed(["a"], familyId)).rejects.toMatchObject({ kind: "daily_limit" });
    expect(sent()).toHaveLength(0);
  });
});
