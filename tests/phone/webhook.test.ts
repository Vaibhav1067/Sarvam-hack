import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { webhookToken } from "@/lib/phone/token";
import { createWorld, type World } from "../helpers/world";
import { PHONE_ENV, stubPhoneEnv } from "./env";
import { ASHA_PHONE } from "./family";
import transcript from "./fixtures/transcript.json";
import { deliver, placedCall, result, variables, type Payload } from "./results";
import { createFakeVoice, type FakeVoice } from "./voice";

let world: World;
let voice: FakeVoice;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T11:00:00+05:30") });
  stubPhoneEnv({ CALL_ALLOWLIST: ASHA_PHONE });
  voice = createFakeVoice(world);
});
afterEach(() => vi.useRealTimers());

const rows = async (table: "calls" | "notes" | "ai_cache") =>
  (await world.db.query<Record<string, unknown>>(`select * from ${table}`)).rows;

describe("who may report a call", () => {
  const UNKNOWN = "6f9619ff-8b86-4d01-b42d-00c04fc964ff";

  it.each<[string, (metadata: { call_id: string; token: string }) => unknown]>([
    ["a wrong token", (m) => result({ ...m, token: "0".repeat(64) })],
    ["no token", (m) => result({ call_id: m.call_id } as typeof m)],
    ["no metadata", (m) => result(m, { webhook_config: { url: "https://ghar.test" } })],
    ["no webhook config", (m) => result(m, { webhook_config: undefined })],
    ["a token for another call", (m) => result({ call_id: m.call_id, token: webhookToken(PHONE_ENV.SARVAM_WEBHOOK_SECRET, UNKNOWN) })],
    ["a call we never made", () => result({ call_id: UNKNOWN, token: webhookToken(PHONE_ENV.SARVAM_WEBHOOK_SECRET, UNKNOWN) })],
    ["the secret in place of the token", (m) => result({ ...m, token: PHONE_ENV.SARVAM_WEBHOOK_SECRET })],
    ["a body that is not an object", () => "hello"],
  ])("refuses %s with no details, and changes nothing", async (_, forge) => {
    const { metadata } = await placedCall(voice);
    const response = await deliver(forge(metadata));
    expect(response.status).toBe(401);
    expect(await response.text()).toBe("");
    expect(await rows("calls")).toMatchObject([{ status: "ringing", result_saved_at: null, result_claimed_at: null }]);
    expect(await rows("notes")).toEqual([]);
    expect(voice.transcripts()).toEqual([]);
  });

  it("refuses everything while the secret is too short", async () => {
    const { metadata } = await placedCall(voice);
    vi.stubEnv("SARVAM_WEBHOOK_SECRET", "short");
    expect((await deliver(result({ ...metadata, token: webhookToken("short", metadata.call_id) }))).status).toBe(401);
  });

  it("refuses a genuine call id with a result it cannot read", async () => {
    const { metadata } = await placedCall(voice);
    expect((await deliver(result(metadata, { status: "ringing" }))).status).toBe(400);
    expect(await rows("calls")).toMatchObject([{ status: "ringing", result_claimed_at: null }]);
  });
});

describe("a call that did not connect", () => {
  it.each(["no_answer", "busy", "failed"])("is recorded as %s, with no note", async (status) => {
    const { metadata } = await placedCall(voice);
    const fixture = (await import(`./fixtures/webhook-${status.replace("_", "-")}.json`)).default;
    const response = await deliver({ ...fixture, webhook_config: { url: "https://ghar.test", metadata } });
    expect(response.status).toBe(200);
    expect(await rows("calls")).toMatchObject([{ status, attempt_id: "attempt-1", transcript: null, needs_family_call: false }]);
    expect((await rows("calls"))[0]!.result_saved_at).not.toBeNull();
    expect(await rows("notes")).toEqual([]);
  });

  it("still works after the switch is turned off", async () => {
    const { metadata } = await placedCall(voice);
    vi.stubEnv("PHONE_AGENT_ENABLED", "");
    expect((await deliver(result(metadata, { status: "busy", final_agent_variables: null }))).status).toBe(200);
  });
});

describe("consent", () => {
  it.each([true, "true", "True", " yes "])("is given by %j", async (share_consent) => {
    const { metadata } = await placedCall(voice);
    expect((await deliver(result(metadata, variables({ share_consent })))).status).toBe(200);
    expect(await rows("calls")).toMatchObject([{ status: "completed" }]);
  });

  it.each<[string, Payload]>([
    ["false", variables({ share_consent: "false" })],
    ["no", variables({ share_consent: "no" })],
    ["empty", variables({ share_consent: "" })],
    ["null", variables({ share_consent: null })],
    ["missing", variables({ share_consent: undefined })],
    ["without any variables", { final_agent_variables: null }],
  ])("is not given when it is %s, and then no word is kept anywhere", async (_, change) => {
    const { metadata } = await placedCall(voice);
    voice.messages = transcript.messages as typeof voice.messages;
    expect((await deliver(result(metadata, change))).status).toBe(200);
    expect(await rows("calls")).toMatchObject([{ status: "declined", transcript: null }]);
    expect(await rows("notes")).toEqual([]);
    // Only the question was translated. Their words were never even fetched.
    expect(await rows("ai_cache")).toHaveLength(1);
    expect(voice.transcripts()).toEqual([]);
    expect(JSON.stringify(await rows("calls"))).not.toMatch(/pickle|अचार/);
  });
});
