import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { webhookToken } from "@/lib/phone/token";
import { createWorld, type World } from "../helpers/world";
import { PHONE_ENV, stubPhoneEnv } from "./env";
import { ASHA_PHONE, phoneFamily } from "./family";
import { GET as listNotes } from "@/app/api/notes/route";
import { GET as listCalls, POST as place } from "@/app/api/calls/route";
import { CallResponse, CallsResponse, NotesResponse } from "@/lib/contract";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { call } from "../helpers/api";
import transcript from "./fixtures/transcript.json";
import { deliver, placedCall, result, variables, type Payload } from "./results";
import { createFakeVoice, said, type FakeVoice } from "./voice";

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

const STORY = "आज मैंने आम का अचार डाला है, जैसा तुम्हारे दादाजी को पसंद था।";
const MORE = "वे हर दिन दाल के साथ यही अचार खाते थे।";
const heard = () => [
  said("आज आपने घर पर क्या अच्छा बनाया था?", "assistant"),
  said("हाँ, बोलिए।"),
  said(STORY),
  said("क्या मैं यह पूरे परिवार को सुना सकती हूँ?", "assistant"),
  said(MORE),
  said("हाँ, ठीक है।"),
];

const notesOf = async (cookie: string) =>
  NotesResponse.parse(await (await call(listNotes, { cookie })).json()).notes;

describe("a story they agreed to share", () => {
  it("becomes a phone note of their own words, in their language and in English", async () => {
    const { cookie, asha, metadata } = await placedCall(voice);
    voice.messages = heard();
    expect((await deliver(result(metadata))).status).toBe(200);

    expect(await notesOf(cookie)).toEqual([expect.objectContaining({
      memberId: asha.id, source: "phone", status: "ready", error: null, durationMs: 64_500, isNew: true,
      transcript: `${STORY} ${MORE}`, transcriptEn: `[en] ${STORY} ${MORE}`, languageCode: "hi-IN",
    })]);
    expect(await rows("notes")).toMatchObject([{ audio_path: null }]);
    expect(await rows("calls")).toMatchObject([{
      status: "completed", transcript: [STORY, MORE], interaction_id: "20261225/9f1c2b7a", attempt_id: "attempt-1",
    }]);
    expect(voice.transcripts()).toHaveLength(1);
    expect(world.supabase.files.size).toBe(0);
  });

  it("ties the translation to the note, so deleting the note removes it too", async () => {
    const { metadata } = await placedCall(voice);
    voice.messages = heard();
    await deliver(result(metadata));
    const [note] = await rows("notes");
    expect((await rows("ai_cache")).filter((row) => row.note_id === note!.id)).toHaveLength(1);
    await world.db.query("delete from notes");
    expect(JSON.stringify(await rows("ai_cache"))).not.toContain("अचार");
  });

  it("uses the language the transcript names, not the one on their profile", async () => {
    const { cookie, metadata } = await placedCall(voice);
    voice.messages = [said("இன்று நான் மாங்காய் ஊறுகாய் போட்டேன் தெரியுமா", "user", "Tamil")];
    await deliver(result(metadata));
    expect(await notesOf(cookie)).toMatchObject([{ languageCode: "ta-IN" }]);
  });

  it.each<[string, () => void, Payload]>([
    ["the transcript request fails", () => { voice.override = (r) => r.path.includes("/transcripts/") ? new Response("no", { status: 500 }) : undefined; }, {}],
    ["Sarvam has no messages for the call", () => { voice.messages = []; }, {}],
    ["there is no interaction id", () => { voice.messages = heard(); }, { interaction_id: null }],
  ])("falls back to the English words when %s", async (_, arrange, change) => {
    const { cookie, metadata } = await placedCall(voice);
    arrange();
    const translated = world.sarvam.calls.length;
    expect((await deliver(result(metadata, change))).status).toBe(200);
    const english = "Today I made mango pickle, the way your grandfather liked it.";
    expect(await notesOf(cookie)).toMatchObject([
      { transcript: english, transcriptEn: english, languageCode: "en-IN", status: "ready" },
    ]);
    expect(await rows("calls")).toMatchObject([{ status: "completed", transcript: [english] }]);
    expect(world.sarvam.calls).toHaveLength(translated);
  });

  it("makes no note when they said nothing", async () => {
    const { metadata } = await placedCall(voice);
    voice.messages = [said("नमस्ते, क्या आप मुझे सुन सकती हैं?", "assistant")];
    expect((await deliver(result(metadata, { interaction_transcript: null }))).status).toBe(200);
    expect(await rows("calls")).toMatchObject([{ status: "completed", transcript: null }]);
    expect(await rows("notes")).toEqual([]);
  });
});

describe("when someone sounds unwell or upset", () => {
  it.each([true, "true", "Yes"])("never makes a note, even with consent (%j)", async (needs_family_call) => {
    const { cookie, asha, metadata } = await placedCall(voice);
    voice.messages = heard();
    expect((await deliver(result(metadata, variables({ needs_family_call })))).status).toBe(200);
    expect(await rows("calls")).toMatchObject([{ status: "completed", needs_family_call: true, transcript: null }]);
    expect(await rows("notes")).toEqual([]);
    expect(voice.transcripts()).toEqual([]);
    const { alerts } = CallsResponse.parse(await (await call(listCalls, { cookie })).json());
    expect(alerts).toMatchObject([{ memberId: asha.id, name: "Asha", phone: ASHA_PHONE }]);
  });

  it("raises the alert even without consent", async () => {
    const { metadata } = await placedCall(voice);
    await deliver(result(metadata, variables({ share_consent: "false", needs_family_call: "true" })));
    expect(await rows("calls")).toMatchObject([{ status: "declined", needs_family_call: true }]);
  });
});

describe("delivering a result again", () => {
  const snapshot = async () => ({ calls: await rows("calls"), notes: await rows("notes") });

  it("answers 200 and changes nothing, even if it now says something else", async () => {
    const { metadata } = await placedCall(voice);
    voice.messages = heard();
    await deliver(result(metadata));
    const first = await snapshot();
    vi.setSystemTime(new Date("2026-12-25T11:10:00+05:30"));
    for (const again of [result(metadata), result(metadata, { status: "failed" })]) {
      expect((await deliver(again)).status).toBe(200);
    }
    expect(await snapshot()).toEqual(first);
    expect(voice.transcripts()).toHaveLength(1);
  });

  it("creates one note when two deliveries arrive at the same moment", async () => {
    const { metadata } = await placedCall(voice);
    voice.messages = heard();
    const responses = await Promise.all([deliver(result(metadata)), deliver(result(metadata))]);
    expect(responses.map((r) => r.status)).toEqual([200, 200]);
    expect(await rows("notes")).toHaveLength(1);
    expect(voice.transcripts()).toHaveLength(1);
  });

  it("answers 500 when our work fails, keeps nothing half made, and finishes next time", async () => {
    const { cookie, metadata } = await placedCall(voice);
    voice.messages = heard();
    world.sarvam.override = () => sarvamError(400, "invalid_request_error");
    const failed = await deliver(result(metadata));
    expect(failed.status).toBe(500);
    expect(await failed.text()).toBe("");
    expect(await rows("notes")).toEqual([]);
    expect(await rows("calls")).toMatchObject([
      { status: "ringing", result_claimed_at: null, result_saved_at: null, transcript: null },
    ]);

    world.sarvam.override = null;
    expect((await deliver(result(metadata))).status).toBe(200);
    expect(await notesOf(cookie)).toMatchObject([{ status: "ready", transcriptEn: `[en] ${STORY} ${MORE}` }]);
  });

  it("finishes the work of a delivery that died halfway", async () => {
    const { callId, familyId, asha, metadata } = await placedCall(voice);
    voice.messages = heard();
    await world.db.query(
      "insert into notes (id, family_id, member_id, source, status) values ($1, $2, $3, 'phone', 'transcribing')",
      [callId, familyId, asha.id],
    );
    await world.db.query("update calls set result_claimed_at = $1", ["2026-12-25T05:00:00Z"]);
    expect((await deliver(result(metadata))).status).toBe(200);
    expect(await rows("notes")).toMatchObject([{ id: callId, status: "ready" }]);
  });

  it("keeps a result that arrives before the request that placed the call has finished", async () => {
    const family = await phoneFamily();
    voice.messages = heard();
    voice.override = async (request) => {
      if (!request.path.endsWith("/outbounds")) return undefined;
      const { metadata } = (request.body as { webhook_config: { metadata: { call_id: string; token: string } } }).webhook_config;
      expect((await deliver(result(metadata))).status).toBe(200);
      return Response.json({ attempt_id: "attempt-1" });
    };
    const response = await call(place, { cookie: family.cookie, body: { memberId: family.asha.id, question: "What did you cook?" } });
    expect(CallResponse.parse(await response.json()).call.status).toBe("completed");
    expect(await rows("calls")).toMatchObject([{ status: "completed", attempt_id: "attempt-1" }]);
    expect(await rows("notes")).toHaveLength(1);
  });
});
