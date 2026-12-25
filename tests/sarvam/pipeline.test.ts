import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createWorld, type World } from "../helpers/world";
import { translate } from "@/lib/sarvam/translate";
import { speak } from "@/lib/sarvam/speak";
import { transcribe } from "@/lib/sarvam/transcribe";
import { getAudio } from "@/lib/db/storage";

let world: World;
let familyId: string;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  familyId = await addFamily("AAAA");
});

async function addFamily(code: string) {
  const { rows } = await world.db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Test', $1) returning id", [code]);
  return rows[0]!.id;
}
const usage = async () =>
  (await world.db.query<{ product: string; units: string; estimated_credits: string; family_id: string }>(
    "select * from usage_log order by created_at")).rows;
const callsTo = (path: string) => world.sarvam.calls.filter((c) => c.path === path);
const hello = () => translate({ text: "Hello", from: "en-IN", to: "ta-IN", scope: { familyId } });

describe("caching", () => {
  it("pays once for the same translation", async () => {
    expect(await hello()).toBe("[ta] Hello");
    expect(await hello()).toBe("[ta] Hello");
    expect(callsTo("/translate")).toHaveLength(1);
    expect(await usage()).toHaveLength(1);
  });

  it("does not share results between families", async () => {
    await hello();
    const other = await addFamily("BBBB");
    await translate({ text: "Hello", from: "en-IN", to: "ta-IN", scope: { familyId: other } });
    expect(callsTo("/translate")).toHaveLength(2);
  });

  it("stores speech privately once and reuses it", async () => {
    const say = () => speak({ text: "வணக்கம்", language: "ta-IN", speaker: "vijay_ta_narration", scope: { familyId } });
    const path = await say();
    expect(await say()).toBe(path);
    expect(callsTo("/text-to-speech")).toHaveLength(1);
    expect((await getAudio(path)).byteLength).toBeGreaterThan(1_000);
  });
});

describe("credit safety", () => {
  it("logs an estimate after each paid call", async () => {
    await hello();
    const [row] = await usage();
    expect(row).toMatchObject({ product: "translate", family_id: familyId });
    expect(Number(row!.units)).toBe(5);
    expect(Number(row!.estimated_credits)).toBeCloseTo(0.01);
  });

  it("stops before the call once today's total passes the limit", async () => {
    vi.stubEnv("DAILY_CREDIT_LIMIT", "5");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 5.1)");
    await expect(hello()).rejects.toMatchObject({ kind: "daily_limit" });
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("starts again the next day in India", async () => {
    vi.stubEnv("DAILY_CREDIT_LIMIT", "5");
    await world.db.exec(
      "insert into usage_log (product, units, estimated_credits, created_at) values ('speak', 1, 50, now() - interval '25 hours')");
    await expect(hello()).resolves.toBe("[ta] Hello");
  });
});

describe("translate", () => {
  it("does not pay to translate into the same language", async () => {
    expect(await translate({ text: "Hello", from: "en-IN", to: "en-IN", scope: { familyId } })).toBe("Hello");
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("splits long text and joins the results in order", async () => {
    const text = Array.from({ length: 60 }, (_, i) => `This is sentence number ${i}.`).join(" ");
    const result = await translate({ text, from: "en-IN", to: "hi-IN", scope: { familyId } });
    expect(callsTo("/translate").length).toBeGreaterThan(1);
    expect(result.replaceAll("[hi] ", "")).toBe(text);
  });

  it("uses the wider model for a language Mayura does not know", async () => {
    await translate({ text: "سلام", from: "ur-IN", to: "en-IN", scope: { familyId } });
    expect(callsTo("/translate")[0]!.body).toMatchObject({ model: "sarvam-translate:v1", mode: "formal" });
  });

  it("asks Mayura for everyday speech", async () => {
    await hello();
    expect(callsTo("/translate")[0]!.body).toMatchObject({ model: "mayura:v1", mode: "modern-colloquial" });
  });
});

describe("transcribe", () => {
  it("lets Saaras detect the language", async () => {
    const result = await transcribe({
      audio: new Uint8Array([1, 2, 3]), contentType: "audio/webm", durationMs: 9_000, scope: { familyId },
    });
    expect(result).toEqual({ transcript: "आज मैंने आम का अचार डाला है।", languageCode: "hi-IN" });
    const { body } = callsTo("/speech-to-text")[0]!;
    expect(body).toMatchObject({ model: "saaras:v4", mode: "transcribe" });
    expect(body).not.toHaveProperty("language_code");
    expect(Number((await usage())[0]!.units)).toBe(9);
  });
});
