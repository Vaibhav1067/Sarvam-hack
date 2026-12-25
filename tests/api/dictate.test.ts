import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as speak } from "@/app/api/dictate/route";
import { DictateResponse } from "@/lib/contract";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { toneWav } from "../../scripts/offline/tone";
import { rows } from "../episode/helpers";
import { call, createFamily, joinFamily, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

function form(audio: BlobPart = toneWav(3, 200), durationMs: number | string = 3_000) {
  const data = new FormData();
  data.set("audio", new Blob([audio], { type: "audio/wav" }), "note.wav");
  data.set("durationMs", String(durationMs));
  return data;
}
const send = (cookie: string, data = form()) => call(speak, { cookie, form: data });
const textOf = async (response: Response) => {
  if (!response.ok) throw new Error(`${response.status}: ${await response.text()}`);
  return DictateResponse.parse(await response.json());
};
const heard = (text: string, language_code?: string) => () => ({
  body: {
    request_id: "x", model: "dictate-v1", transcript: text, text, language_code, corrections: [],
    usage: { audio_duration_s: 3, words: 1 },
  },
});

describe("speaking a question", () => {
  it("gives back the tidy text in the speaker's own language", async () => {
    const { cookie } = await createFamily();
    expect(await textOf(await send(cookie))).toEqual({ text: "How does Dadi make her mango pickle?", languageCode: "en-IN" });
    const [sent] = world.sarvam.calls;
    expect(sent!.path).toBe("/v2/dictate");
    expect(sent!.body).toMatchObject({ language_code: "auto", mode: "transcribe" });
  });

  it("keeps nothing, and pays by the second each time", async () => {
    const { cookie } = await createFamily();
    await textOf(await send(cookie));
    await textOf(await send(cookie));
    expect(world.sarvam.calls).toHaveLength(2);
    expect(world.supabase.files.size).toBe(0);
    for (const table of ["notes", "ai_cache"]) expect(await rows(world, `select * from ${table}`)).toEqual([]);
    expect(await rows(world, "select product, units::float as units from usage_log")).toEqual([
      { product: "dictate", units: 3 }, { product: "dictate", units: 3 },
    ]);
  });

  it("uses our code for Odia", async () => {
    const { cookie } = await createFamily("Das", person({ language: "od-IN" }));
    world.sarvam.override = heard("ଆଚାର", "or-IN");
    expect((await textOf(await send(cookie))).languageCode).toBe("od-IN");
  });

  it("answers with no text when nothing was heard", async () => {
    const { cookie } = await createFamily();
    world.sarvam.override = heard("  ");
    expect(await textOf(await send(cookie))).toEqual({ text: "", languageCode: null });
  });

  it("needs a family cookie", async () => {
    expect((await call(speak, { form: form() })).status).toBe(401);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it.each([
    ["a file that is not audio", form("<html></html>"), /recording/],
    ["an accidental tap", form(undefined, 400), /short/],
    ["a recording over 28 seconds", form(undefined, 60_000), /28 seconds/],
    ["a WAV file longer than it claims", form(toneWav(40, 200), 5_000), /28 seconds/],
    ["a very large file", form(Buffer.concat([toneWav(1, 200), Buffer.alloc(4_300_000)])), /large/],
    ["no recording", new FormData(), /missing/],
  ])("refuses %s before paying for it", async (_, data, message) => {
    const { cookie } = await createFamily();
    const response = await send(cookie, data);
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toMatch(message);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("says so kindly when Sarvam cannot do it", async () => {
    const { cookie } = await createFamily();
    world.sarvam.override = () => sarvamError(400, "invalid_request_error");
    const response = await send(cookie);
    expect(response.status).toBe(503);
    expect((await response.json()).error.message).toMatch(/recording/);
  });

  it("stops at today's limit for the whole app", async () => {
    const { cookie } = await createFamily();
    vi.stubEnv("DAILY_CREDIT_LIMIT", "0.0001");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 1)");
    expect((await send(cookie)).status).toBe(429);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("limits how often one person and one family speak in a day", async () => {
    const asha = await createFamily();
    const statuses: number[] = [];
    for (let i = 0; i < 31; i++) statuses.push((await send(asha.cookie, form(toneWav(2, 200), 2_000))).status);
    expect(statuses.slice(0, 30).every((s) => s === 200)).toBe(true);
    expect(statuses[30]).toBe(429);
    // Someone else in the family has their own count.
    const kavin = await joinFamily(asha.data.family.inviteCode, person({ name: "Kavin" }));
    expect((await send(kavin.cookie)).status).toBe(200);
  }, 30_000);
});
