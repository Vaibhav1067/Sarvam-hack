import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { createWorld, type World } from "../helpers/world";
import { decide, decidedBefore } from "@/lib/sarvam/decide";

let world: World;
let familyId: string;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  familyId = (await world.db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Test', 'AAAA') returning id")).rows[0]!.id;
});

const QUESTIONS = {
  worried: { type: "noul", instructions: "Is help needed?" },
  mood: { type: "choice", criteria: { happy: "Glad.", ordinary: "Plain.", "sad or serious": "Heavy." } },
} as const;
const ask = (state = "I fell and cannot get up.") => ({ state, questions: QUESTIONS, scope: { familyId } });

const sent = () => world.sarvam.calls.filter((c) => c.path === "/v2/systemone");
const rows = async (sql: string) => (await world.db.query<Record<string, string>>(sql)).rows;
const reply = (answers: unknown) => {
  world.sarvam.override = () => ({ body: { model: "sarvam-prism", answers, usage: { input_tokens: 120, output_tokens: 0 } } });
};

describe("asking Sarvam Prism", () => {
  it("sends every question about one state in one request, and returns the answers", async () => {
    const answers = await decide(ask());
    expect(sent()).toHaveLength(1);
    expect(sent()[0]!.body).toEqual({ model: "sarvam-prism", state: "I fell and cannot get up.", questions: QUESTIONS });
    expect(answers.worried?.noul).toBeGreaterThan(0.9);
    expect(answers.mood?.choice).toBe("sad or serious");
  });

  it("logs the tokens it read", async () => {
    reply({ worried: { type: "noul", noul: 0.2 }, mood: { type: "choice", choice: "happy", confidence: 1, probabilities: { happy: 1 } } });
    await decide(ask());
    const [row] = await rows("select * from usage_log");
    expect(row).toMatchObject({ product: "decide", family_id: familyId });
    expect(Number(row!.units)).toBe(120);
    expect(Number(row!.estimated_credits)).toBeCloseTo(0.00048, 6);
  });

  it("pays once for the same state, and can look the answer up without paying", async () => {
    expect(await decidedBefore(ask())).toBeNull();
    expect(sent()).toHaveLength(0);
    const first = await decide(ask());
    expect(await decide(ask())).toEqual(first);
    expect(await decidedBefore(ask())).toEqual(first);
    expect(sent()).toHaveLength(1);
  });

  it.each<[string, unknown]>([
    ["a probability above one", { type: "noul", noul: 7 }],
    ["words for a probability", { type: "noul", noul: "yes" }],
    ["nothing", undefined],
  ])("leaves out an answer that is %s", async (_, worried) => {
    reply({ worried, mood: { type: "choice", choice: "angry", confidence: 1, probabilities: { angry: 1 } } });
    expect(await decide(ask())).toEqual({});
    expect(await rows("select * from ai_cache")).toEqual([]);
  });

  it("survives a reply with no answers at all", async () => {
    world.sarvam.override = () => ({ body: {} });
    expect(await decide(ask())).toEqual({});
  });

  it("does not call once today's credits are used", async () => {
    vi.stubEnv("DAILY_CREDIT_LIMIT", "1");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 2)");
    await expect(decide(ask())).rejects.toMatchObject({ kind: "daily_limit" });
    expect(sent()).toHaveLength(0);
  });

  it("reports a refusal as a Sarvam error", async () => {
    world.sarvam.override = () => sarvamError(402, "insufficient_quota_error");
    await expect(decide(ask())).rejects.toMatchObject({ name: "SarvamError", kind: "no_credits" });
  });
});
