import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as listCalls } from "@/app/api/calls/route";
import { GET as count, POST as record } from "@/app/api/talks/route";
import { CallsResponse, TalksResponse } from "@/lib/contract";
import { call, joinFamily, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import { stubPhoneEnv } from "./env";
import { ASHA_PHONE, phoneFamily } from "./family";
import { deliver, placedCall, result, variables } from "./results";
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

const talk = (cookie: string, memberId: string, episodeId: string | null = null) =>
  call(record, { cookie, body: { memberId, episodeId } });
const thisWeek = async (response: Response) => {
  expect(response.status).toBe(200);
  return TalksResponse.parse(await response.json()).thisWeek;
};
const minutesLater = (minutes: number) => vi.setSystemTime(new Date(Date.now() + minutes * 60_000));

async function episodeOf(familyId: string) {
  const { rows } = await world.db.query<{ id: string }>(
    "insert into episodes (family_id, status) values ($1, 'ready') returning id", [familyId],
  );
  return rows[0]!.id;
}

describe("did you talk", () => {
  it("records who rang whom, after which episode", async () => {
    const { cookie, familyId, kavin, asha } = await phoneFamily();
    const episodeId = await episodeOf(familyId);
    expect(await thisWeek(await talk(cookie, asha.id, episodeId))).toBe(1);
    expect((await world.db.query("select member_id, called_member_id, episode_id from family_talks")).rows)
      .toEqual([{ member_id: kavin.id, called_member_id: asha.id, episode_id: episodeId }]);
    expect(await thisWeek(await call(count, { cookie }))).toBe(1);
  });

  it("counts two taps within 10 minutes once", async () => {
    const { cookie, asha } = await phoneFamily();
    await talk(cookie, asha.id);
    minutesLater(9);
    expect(await thisWeek(await talk(cookie, asha.id))).toBe(1);
    minutesLater(2);
    expect(await thisWeek(await talk(cookie, asha.id))).toBe(2);
  });

  it("counts two taps at the same moment once", async () => {
    const { cookie, asha } = await phoneFamily();
    await Promise.all([talk(cookie, asha.id), talk(cookie, asha.id)]);
    expect(await thisWeek(await call(count, { cookie }))).toBe(1);
  });

  it("counts different people separately", async () => {
    const sharma = await phoneFamily();
    const code = (await world.db.query<{ invite_code: string }>("select invite_code from families")).rows[0]!.invite_code;
    const meera = await joinFamily(code, person({ name: "Meera", relation: "Bua" }));
    await talk(sharma.cookie, sharma.asha.id);
    await talk(meera.cookie, sharma.asha.id);
    expect(await thisWeek(await talk(sharma.cookie, meera.data.me.id))).toBe(3);
  });

  it("only counts the last seven days, for this family", async () => {
    const sharma = await phoneFamily("Sharma");
    const rao = await phoneFamily("Rao");
    await talk(sharma.cookie, sharma.asha.id);
    expect(await thisWeek(await call(count, { cookie: rao.cookie }))).toBe(0);
    minutesLater(7 * 24 * 60 - 1);
    expect(await thisWeek(await call(count, { cookie: sharma.cookie }))).toBe(1);
    minutesLater(2);
    expect(await thisWeek(await call(count, { cookie: sharma.cookie }))).toBe(0);
  });

  it("refuses another family's member or episode", async () => {
    const sharma = await phoneFamily("Sharma");
    const rao = await phoneFamily("Rao");
    expect((await talk(rao.cookie, sharma.asha.id)).status).toBe(404);
    expect((await talk(rao.cookie, rao.asha.id, await episodeOf(sharma.familyId))).status).toBe(404);
    expect((await world.db.query("select * from family_talks")).rows).toEqual([]);
  });

  it("does not count ringing yourself", async () => {
    const { cookie, kavin } = await phoneFamily();
    expect((await talk(cookie, kavin.id)).status).toBe(400);
  });

  it("needs a family cookie", async () => {
    const { asha } = await phoneFamily();
    expect((await call(record, { body: { memberId: asha.id, episodeId: null } })).status).toBe(401);
    expect((await call(count, {})).status).toBe(401);
  });

  it("clears the alert about that person", async () => {
    const { cookie, asha, metadata } = await placedCall(voice);
    await deliver(result(metadata, variables({ needs_family_call: "true" })));
    const alerts = async () => CallsResponse.parse(await (await call(listCalls, { cookie })).json()).alerts;
    expect(await alerts()).toHaveLength(1);
    minutesLater(3);
    await talk(cookie, asha.id);
    expect(await alerts()).toEqual([]);
  });
});
