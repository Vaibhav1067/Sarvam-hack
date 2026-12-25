import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as list, POST as place } from "@/app/api/calls/route";
import { POST as addMember } from "@/app/api/members/route";
import { CallResponse, CallsResponse, FamilyResponse } from "@/lib/contract";
import { isWebhookToken } from "@/lib/phone/token";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { call, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import { PHONE_ENV, stubPhoneEnv } from "./env";
import { ASHA_PHONE, phoneFamily } from "./family";
import { createFakeVoice, type FakeVoice } from "./voice";

let world: World;
let voice: FakeVoice;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  // Late in the morning in India. The database follows this clock too.
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-25T11:00:00+05:30") });
  stubPhoneEnv({ CALL_ALLOWLIST: ASHA_PHONE });
  voice = createFakeVoice(world);
});
afterEach(() => vi.useRealTimers());

const QUESTION = "What did you cook today?";
const ask = (cookie: string, memberId: string, question = QUESTION) =>
  call(place, { cookie, body: { memberId, question } });
const rows = async () => (await world.db.query<Record<string, unknown>>("select * from calls order by created_at")).rows;
const messageOf = async (response: Response) => (await response.json()).error.message as string;

describe("asking the agent to phone someone", () => {
  it("rings them once and writes the call down", async () => {
    const { cookie, asha } = await phoneFamily();
    const response = await ask(cookie, asha.id);
    expect(response.status).toBe(201);
    const { call: placed } = CallResponse.parse(await response.json());
    expect(placed).toMatchObject({ memberId: asha.id, status: "ringing" });
    expect(await rows()).toMatchObject([{ id: placed.id, attempt_id: "attempt-1", status: "ringing" }]);
    expect(voice.calls()).toHaveLength(1);
  });

  it("tells the agent who is calling and asks in the member's language", async () => {
    const { cookie, asha } = await phoneFamily();
    await ask(cookie, asha.id);
    const body = voice.calls()[0]!.body as {
      app_config: { agent_variables: Record<string, string>; app_overrides: Record<string, string> };
      user_config: { user_phone_number: string };
      webhook_config: { url: string; metadata: { call_id: string; token: string } };
    };
    expect(body.app_config.agent_variables).toEqual({
      member_name: "Asha", family_name: "Sharma", caller_name: "Kavin",
      question: `[hi] ${QUESTION}`, language: "Hindi",
    });
    expect(body.app_config.app_overrides).toEqual({ initial_language_name: "Hindi" });
    expect(body.user_config.user_phone_number).toBe(ASHA_PHONE);
    const { call_id, token } = body.webhook_config.metadata;
    expect(call_id).toBe((await rows())[0]!.id);
    expect(isWebhookToken(PHONE_ENV.SARVAM_WEBHOOK_SECRET, call_id, token)).toBe(true);
    expect(JSON.stringify(body)).not.toContain(PHONE_ENV.SARVAM_WEBHOOK_SECRET);
    // Kavin listens in Tamil but typed in English, so that is what it is translated from.
    expect(world.sarvam.calls[0]!.body).toMatchObject({ source_language_code: "en-IN", target_language_code: "hi-IN" });
  });

  it("does not translate a question already in their language", async () => {
    const { cookie, asha } = await phoneFamily();
    await ask(cookie, asha.id, "आज आपने क्या बनाया?");
    expect(world.sarvam.calls).toHaveLength(0);
    expect(voice.calls()).toHaveLength(1);
  });

  it("needs a family cookie", async () => {
    const { asha } = await phoneFamily();
    expect((await call(place, { body: { memberId: asha.id, question: QUESTION } })).status).toBe(401);
  });

  it("needs a real question", async () => {
    const { cookie, asha } = await phoneFamily();
    const response = await ask(cookie, asha.id, " a ");
    expect(response.status).toBe(400);
    expect(await messageOf(response)).toBe("Please write a question.");
  });
});

describe("when the call may not be placed", () => {
  const refused = async (response: Response, status: number, message: RegExp) => {
    expect(response.status).toBe(status);
    expect(await messageOf(response)).toMatch(message);
    expect(voice.calls()).toHaveLength(0);
    expect(world.sarvam.calls).toHaveLength(0);
    expect(await rows()).toEqual([]);
  };

  it("does not reach into another family", async () => {
    const sharma = await phoneFamily("Sharma");
    const rao = await phoneFamily("Rao");
    await refused(await ask(rao.cookie, sharma.asha.id), 404, /your family/);
  });

  it("needs their consent", async () => {
    const { cookie, asha } = await phoneFamily("Sharma", { phoneConsent: false });
    await refused(await ask(cookie, asha.id), 409, /agreed/);
  });

  it("needs their number on the allow list", async () => {
    const { cookie, asha } = await phoneFamily();
    vi.stubEnv("CALL_ALLOWLIST", "");
    await refused(await ask(cookie, asha.id), 409, /add the number/);
  });

  it("waits for a decent hour", async () => {
    vi.setSystemTime(new Date("2026-12-25T21:30:00+05:30"));
    const { cookie, asha } = await phoneFamily();
    await refused(await ask(cookie, asha.id), 409, /India time/);
  });

  it("is off without the switch", async () => {
    const { cookie, asha } = await phoneFamily();
    vi.stubEnv("PHONE_AGENT_ENABLED", "");
    await refused(await ask(cookie, asha.id), 503, /switched off/);
  });

  it("limits how many calls a family places in a day", async () => {
    const { cookie } = await phoneFamily();
    const numbers = Array.from({ length: 6 }, (_, i) => `+91987650000${i}`);
    vi.stubEnv("CALL_ALLOWLIST", numbers.join(","));
    const statuses: number[] = [];
    for (const phone of numbers) {
      const added = await call(addMember, { cookie, body: { ...person({ name: phone }), phone, phoneConsent: true } });
      const { family } = FamilyResponse.parse(await added.json());
      statuses.push((await ask(cookie, family.members.find((m) => m.name === phone)!.id)).status);
    }
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });

  it("does not count a call that the rules stopped", async () => {
    const { cookie, asha } = await phoneFamily();
    vi.setSystemTime(new Date("2026-12-25T21:30:00+05:30"));
    for (let i = 0; i < 6; i++) expect((await ask(cookie, asha.id)).status).toBe(409);
    vi.setSystemTime(new Date("2026-12-26T09:05:00+05:30"));
    expect((await ask(cookie, asha.id)).status).toBe(201);
  });
});

describe("never ringing twice", () => {
  it("rings once when two taps arrive at the same moment", async () => {
    const { cookie, asha } = await phoneFamily();
    const responses = await Promise.all([ask(cookie, asha.id), ask(cookie, asha.id)]);
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(voice.calls()).toHaveLength(1);
    expect(await rows()).toHaveLength(1);
  });

  it("allows the next call after 20 hours", async () => {
    const { cookie, asha } = await phoneFamily();
    await ask(cookie, asha.id);
    vi.setSystemTime(new Date("2026-12-26T09:00:00+05:30"));
    expect((await ask(cookie, asha.id)).status).toBe(201);
    expect(voice.calls()).toHaveLength(2);
  });

  it("can be asked again at once when Sarvam refused the call", async () => {
    const { cookie, asha } = await phoneFamily();
    voice.override = () => Response.json({ detail: "bad" }, { status: 422 });
    const response = await ask(cookie, asha.id);
    expect(response.status).toBe(503);
    expect(await messageOf(response)).toMatch(/could not be placed/);
    expect(await rows()).toMatchObject([{ status: "failed", attempt_id: null }]);

    voice.override = null;
    expect((await ask(cookie, asha.id)).status).toBe(201);
  });

  it("holds back when it cannot tell whether the phone rang", async () => {
    const { cookie, asha } = await phoneFamily();
    voice.override = () => new Response("boom", { status: 500 });
    const response = await ask(cookie, asha.id);
    expect(response.status).toBe(503);
    expect(await messageOf(response)).toMatch(/could not tell/);
    expect(await rows()).toMatchObject([{ status: "placing" }]);

    voice.override = null;
    expect((await ask(cookie, asha.id)).status).toBe(409);
    expect(voice.calls()).toHaveLength(1);
  });

  it("does not ring when the question cannot be translated, and allows another try", async () => {
    const { cookie, asha } = await phoneFamily();
    world.sarvam.override = () => sarvamError(400, "invalid_request_error");
    expect((await ask(cookie, asha.id)).status).toBe(503);
    expect(voice.calls()).toHaveLength(0);
    expect(await rows()).toMatchObject([{ status: "failed", attempt_id: null }]);
  });
});

const listCalls = async (cookie: string) => CallsResponse.parse(await (await call(list, { cookie })).json());

/** A finished call that left a worry behind, as the webhook would write it. */
async function worry(familyId: string, memberId: string, hoursAgo = 1) {
  const at = new Date(Date.now() - hoursAgo * 3_600_000).toISOString();
  const { rows: added } = await world.db.query<{ id: string }>(
    `insert into calls (family_id, member_id, status, needs_family_call, created_at, result_saved_at)
     values ($1, $2, 'completed', true, $3, $3) returning id`, [familyId, memberId, at],
  );
  return added[0]!.id;
}

describe("the family's calls", () => {
  it("lists them newest first, for this family only", async () => {
    const sharma = await phoneFamily("Sharma");
    const rao = await phoneFamily("Rao");
    await ask(sharma.cookie, sharma.asha.id);
    vi.setSystemTime(new Date("2026-12-26T10:00:00+05:30"));
    await ask(sharma.cookie, sharma.asha.id);
    const { calls, alerts, enabled } = await listCalls(sharma.cookie);
    expect(calls.map((c) => c.createdAt)).toEqual(["2026-12-26T04:30:00.000Z", "2026-12-25T05:30:00.000Z"]);
    expect(enabled).toBe(true);
    expect(alerts).toEqual([]);
    expect((await listCalls(rao.cookie)).calls).toEqual([]);
  });

  it.each(["PHONE_AGENT_ENABLED", "SARVAM_CONNECTION_ID", "APP_URL"])("is not enabled without %s", async (name) => {
    const { cookie } = await phoneFamily();
    vi.stubEnv(name, "");
    expect((await listCalls(cookie)).enabled).toBe(false);
  });

  it("needs a family cookie", async () => {
    expect((await call(list, {})).status).toBe(401);
  });
});

describe("alerts", () => {
  it("names who to ring, with their number", async () => {
    const { cookie, familyId, asha } = await phoneFamily();
    const callId = await worry(familyId, asha.id);
    expect((await listCalls(cookie)).alerts).toEqual([{ callId, memberId: asha.id, name: "Asha", phone: ASHA_PHONE }]);
  });

  it("is not shown to another family", async () => {
    const sharma = await phoneFamily("Sharma");
    const rao = await phoneFamily("Rao");
    await worry(sharma.familyId, sharma.asha.id);
    expect((await listCalls(rao.cookie)).alerts).toEqual([]);
  });

  it("is dropped after three days", async () => {
    const { cookie, familyId, asha } = await phoneFamily();
    await worry(familyId, asha.id, 71);
    expect((await listCalls(cookie)).alerts).toHaveLength(1);
    vi.setSystemTime(new Date("2026-12-25T13:00:00+05:30"));
    expect((await listCalls(cookie)).alerts).toEqual([]);
  });

  it("goes once someone has talked to them since", async () => {
    const { cookie, familyId, kavin, asha } = await phoneFamily();
    const talk = (hoursAgo: number) => world.db.query(
      "insert into family_talks (family_id, member_id, called_member_id, created_at) values ($1, $2, $3, $4)",
      [familyId, kavin.id, asha.id, new Date(Date.now() - hoursAgo * 3_600_000).toISOString()],
    );
    await worry(familyId, asha.id, 2);
    await talk(3);
    expect((await listCalls(cookie)).alerts).toHaveLength(1);
    await talk(1);
    expect((await listCalls(cookie)).alerts).toEqual([]);
  });
});
