import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { createWorld, type World } from "../helpers/world";
import { advance, callsTo, finish, newEpisode, progressOf, segmentsOf, WORDS } from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

async function scripted() {
  const episode = await newEpisode(world);
  await progressOf(await advance(episode.dadi, episode.id));
  world.sarvam.calls.length = 0;
  return episode;
}

/** Sarvam refuses to speak any text that matches. */
function refuseToSpeak(matches: RegExp) {
  world.sarvam.override = ({ path, body }) =>
    path === "/text-to-speech" && matches.test(String(body.text))
      ? sarvamError(400, "invalid_request_error") : undefined;
}
const DADI_IN_TAMIL = `[ta] ${WORDS["hi-IN"]!.transcript}`;
const failedOf = async (id: string) => (await segmentsOf(world, id)).filter((s) => s.status === "failed");

describe("a piece that cannot be made", () => {
  it("is tried twice, then left as readable text", async () => {
    const { dadi, id } = await scripted();
    refuseToSpeak(/^\[ta\] आज/);
    const progress = await finish(dadi, id);
    expect(progress).toMatchObject({ status: "ready", done: 13, total: 14, failed: 1, readyLanguages: ["hi-IN", "ta-IN"] });
    const [failed] = await failedOf(id);
    expect(failed).toMatchObject({ language: "ta-IN", attempts: 2, text: DADI_IN_TAMIL, audio_path: null });
    expect(failed!.error).toBe("Sarvam could not use this input.");
    expect(callsTo(world, "/text-to-speech").filter((c) => c.body.text === DADI_IN_TAMIL)).toHaveLength(2);
  });

  it("says which part it was", async () => {
    const { dadi, id } = await scripted();
    refuseToSpeak(/./);
    expect((await progressOf(await advance(dadi, id, { language: "ta-IN" }))).message)
      .toBe("Could not make the welcome for Tamil listeners");
  });

  it("fails the episode when a language is left with less than half", async () => {
    const { dadi, id } = await scripted();
    refuseToSpeak(/^\[ta\]/);
    expect(await finish(dadi, id)).toMatchObject({
      status: "failed", failed: 5, message: "This episode could not be finished. You can try again.",
    });
  });
});

describe("when Ghar FM must stop for now", () => {
  it("goes on the next day, without paying twice", async () => {
    const { dadi, id } = await scripted();
    for (let i = 0; i < 3; i++) await progressOf(await advance(dadi, id));
    // The translation still fits under the limit. Speaking it does not.
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 1)");
    const [used] = (await world.db.query<{ total: string }>("select sum(estimated_credits) as total from usage_log")).rows;
    vi.stubEnv("DAILY_CREDIT_LIMIT", String(Number(used!.total) + 0.00001));

    let response = await advance(dadi, id);
    while (response.ok) response = await advance(dadi, id);
    expect(response.status).toBe(429);
    expect((await response.json()).error.code).toBe("daily_limit");
    const segments = await segmentsOf(world, id);
    expect(segments.filter((s) => s.status === "working" || s.status === "failed")).toEqual([]);
    expect(segments.filter((s) => s.status === "pending").every((s) => s.attempts === 0)).toBe(true);

    vi.stubEnv("DAILY_CREDIT_LIMIT", "100");
    expect(await finish(dadi, id)).toMatchObject({ status: "ready", done: 14, failed: 0 });
    expect(callsTo(world, "/text-to-speech")).toHaveLength(10);
    const asked = callsTo(world, "/translate").map((c) => JSON.stringify(c.body));
    expect(new Set(asked).size).toBe(asked.length);
  });

  it.each([
    ["the account has no credits", sarvamError(402, "insufficient_quota_error"), 429, "daily_limit"],
    ["the key is refused", sarvamError(403, "invalid_api_key_error"), 503, "unavailable"],
  ])("does not use up a try when %s", async (_, reply, status, code) => {
    const { dadi, id } = await scripted();
    world.sarvam.override = () => reply;
    for (let i = 0; i < 3; i++) {
      const response = await advance(dadi, id);
      expect(response.status).toBe(status);
      expect((await response.json()).error.code).toBe(code);
    }
    expect((await segmentsOf(world, id)).filter((s) => s.kind !== "original_voice")
      .every((s) => s.status === "pending" && s.attempts === 0)).toBe(true);
  });
});

describe("a worker that vanished", () => {
  const vanish = (attempts: number, secondsAgo: number) => world.db.query(
    `update episode_segments set status = 'working', attempts = $1, claimed_at = now() - make_interval(secs => $2)
     where language = 'ta-IN' and position = 0`, [attempts, secondsAgo]);

  it("has its piece done again by someone else", async () => {
    const { dadi, id } = await scripted();
    await vanish(1, 100);
    expect(await finish(dadi, id)).toMatchObject({ status: "ready", done: 14 });
  });

  it("is not given up on while it may still be working", async () => {
    const { dadi, id } = await scripted();
    await vanish(2, 60);
    for (let i = 0; i < 12; i++) await progressOf(await advance(dadi, id));
    expect(await progressOf(await advance(dadi, id))).toMatchObject({ status: "voicing", done: 13 });
  });

  it("does not keep the episode open for ever", async () => {
    const { dadi, id } = await scripted();
    await vanish(2, 100);
    expect(await finish(dadi, id)).toMatchObject({ status: "ready", done: 13, failed: 1 });
  });
});

const retriesCounted = async () =>
  (await world.db.query<{ n: number }>(
    "select coalesce(sum(hits), 0)::int as n from rate_counters where key like 'retryByFamily:%'")).rows[0]!.n;

/** A finished episode in which everything matching was refused. */
async function finishedWithFailures(matches: RegExp) {
  const episode = await scripted();
  refuseToSpeak(matches);
  const progress = await finish(episode.dadi, episode.id);
  world.sarvam.override = null;
  world.sarvam.calls.length = 0;
  return { ...episode, progress };
}
const retry = (who: Parameters<typeof advance>[0], id: string) => advance(who, id, { language: who.language, retryFailed: true });

describe("trying failed pieces again", () => {
  it("pays only for what failed", async () => {
    const { dadi, id } = await finishedWithFailures(/^\[ta\] आज/);
    expect(await progressOf(await retry(dadi, id))).toMatchObject({ status: "ready", done: 14, failed: 0 });
    expect(callsTo(world, "/text-to-speech").map((c) => c.body.text)).toEqual([DADI_IN_TAMIL]);
    expect(callsTo(world, "/translate")).toHaveLength(0);
    expect(await retriesCounted()).toBe(1);
  });

  it("brings back an episode that had failed", async () => {
    const { dadi, id, progress } = await finishedWithFailures(/^\[ta\]/);
    expect(progress.status).toBe("failed");
    expect(await progressOf(await retry(dadi, id))).toMatchObject({ status: "voicing", failed: 0 });
    expect(await finish(dadi, id)).toMatchObject({ status: "ready", done: 14 });
    expect(callsTo(world, "/text-to-speech")).toHaveLength(5);
  });

  it("costs nothing and counts nothing when nothing failed", async () => {
    const { dadi, id } = await scripted();
    await finish(dadi, id);
    world.sarvam.calls.length = 0;
    expect(await progressOf(await retry(dadi, id))).toMatchObject({ status: "ready" });
    expect(world.sarvam.calls).toHaveLength(0);
    expect(await retriesCounted()).toBe(0);
  });

  it("finishes a retry that died before reopening the episode", async () => {
    const { dadi, id } = await finishedWithFailures(/^\[ta\] आज/);
    await world.db.exec("update episode_segments set status = 'pending', attempts = 0 where status = 'failed'");
    expect(await progressOf(await retry(dadi, id))).toMatchObject({ status: "ready", done: 14 });
  });

  it("is limited for each family", async () => {
    const { dadi, id } = await finishedWithFailures(/^\[ta\] आज/);
    await world.db.query(
      `insert into rate_counters (key, window_start, hits)
       values ($1, to_timestamp(floor(extract(epoch from now()) / 86400) * 86400), 20)`,
      [`retryByFamily:${dadi.familyId}`]);
    expect((await retry(dadi, id)).status).toBe(429);
    expect((await segmentsOf(world, id)).filter((s) => s.status === "failed")).toHaveLength(1);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("waits while another episode is being made", async () => {
    const { dadi, id } = await finishedWithFailures(/^\[ta\] आज/);
    await world.db.query("insert into episodes (family_id) values ($1)", [dadi.familyId]);
    const response = await retry(dadi, id);
    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toMatch(/Another episode/);
    expect(await retriesCounted()).toBe(0);
  });
});

describe("several devices asking to try again at once", () => {
  it("are all answered, and the piece is made once", async () => {
    const { dadi, appa, id } = await finishedWithFailures(/^\[ta\] आज/);
    const responses = await Promise.all([retry(dadi, id), retry(appa, id), retry(dadi, id)]);
    expect(responses.map((r) => r.status)).toEqual([200, 200, 200]);
    expect(await finish(dadi, id)).toMatchObject({ status: "ready", done: 14 });
    expect(callsTo(world, "/text-to-speech")).toHaveLength(1);
  });

  it("do not mistake the episode one of them just reopened for another one", async () => {
    const { dadi, id } = await finishedWithFailures(/^\[ta\] आज/);
    // Another device reopens it just after this request has read it as finished.
    const handle = world.supabase.handle;
    let isFirst = true;
    vi.spyOn(world.supabase, "handle").mockImplementation(async (request) => {
      if (isFirst && request.method === "GET" && request.url.includes("/episode_segments")) {
        isFirst = false;
        await world.db.query("update episodes set status = 'voicing' where id = $1", [id]);
      }
      return handle(request);
    });
    expect((await retry(dadi, id)).status).toBe(200);
  });
});
