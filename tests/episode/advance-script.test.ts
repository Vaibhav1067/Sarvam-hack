import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createWorld, type World } from "../helpers/world";
import { addNote, advance, join, newEpisode, progressOf, rows, startFamily, WORDS } from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

const chats = () => world.sarvam.calls.filter((c) => c.path === "/v2/chat/completions");
const segmentCount = async (episodeId: string) =>
  (await rows<{ n: number }>(world, "select count(*)::int as n from episode_segments where episode_id = $1", [episodeId]))[0]!.n;
const episodeRow = async (episodeId: string) =>
  (await rows<{ status: string; title: string | null; claimed_at: string | null; call_reason: string | null }>(
    world, "select * from episodes where id = $1", [episodeId]))[0]!;

describe("the first advance", () => {
  it("writes the script and plans the show in every language the family uses", async () => {
    const { dadi, id } = await newEpisode(world);
    await join(dadi, { name: "Meera", relation: "Chithi", language: "en-IN" });

    const progress = await progressOf(await advance(dadi, id));
    expect(progress).toMatchObject({ status: "voicing", failed: 0, readyLanguages: [] });
    // Each language has an intro, two notes with their host lines, and an outro. Only the
    // listener who does not speak a note's language gets a second piece for it.
    expect(progress.total).toBe(7 + 7 + 8);
    expect(progress.done).toBe(6); // The real recordings need no work.
    const languages = await rows<{ language: string }>(
      world, "select distinct language from episode_segments where episode_id = $1 order by 1", [id]);
    expect(languages.map((r) => r.language)).toEqual(["en-IN", "hi-IN", "ta-IN"]);
    expect(await episodeRow(id)).toMatchObject({ title: "Voices from home", claimed_at: null, call_reason: expect.any(String) });
    expect(chats()).toHaveLength(1);
  });

  it("gives the writer the notes in the order they were recorded", async () => {
    const { dadi, id } = await newEpisode(world);
    await progressOf(await advance(dadi, id));
    const messages = chats()[0]!.body.messages as { content: string }[];
    expect(JSON.parse(messages[1]!.content).notes.map((n: { transcript: string }) => n.transcript))
      .toEqual([WORDS["hi-IN"]!.transcript, WORDS["ta-IN"]!.transcript]);
  });

  it("writes it once when two people advance together", async () => {
    const { dadi, appa, id } = await newEpisode(world);
    const both = await Promise.all([advance(dadi, id), advance(appa, id)].map(async (r) => progressOf(await r)));
    expect(chats()).toHaveLength(1);
    expect(both.map((p) => p.status)).toContain("voicing");
  });

  it("waits while another request holds the script", async () => {
    const { dadi, id } = await newEpisode(world);
    await world.db.exec("update episodes set claimed_at = now() - interval '80 seconds'");
    expect(await progressOf(await advance(dadi, id))).toMatchObject({ status: "scripting", total: 0 });
    expect(chats()).toHaveLength(0);
  });

  it("starts again cleanly when an earlier try died halfway", async () => {
    const { dadi, id } = await newEpisode(world);
    await world.db.exec("update episodes set claimed_at = now() - interval '100 seconds'");
    await world.db.query(
      "insert into episode_segments (episode_id, language, position, kind, text) values ($1, 'hi-IN', 0, 'host', 'old')", [id]);
    const progress = await progressOf(await advance(dadi, id));
    expect(progress).toMatchObject({ status: "voicing", total: 14 });
    expect(await rows(world, "select 1 from episode_segments where text = 'old'")).toEqual([]);
  });

  it("stops at today's limit and can be done the next day", async () => {
    const { dadi, id } = await newEpisode(world);
    vi.stubEnv("DAILY_CREDIT_LIMIT", "0.0000001");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 1)");
    const response = await advance(dadi, id);
    expect(response.status).toBe(429);
    expect((await response.json()).error.code).toBe("daily_limit");
    expect(await episodeRow(id)).toMatchObject({ status: "scripting", claimed_at: null });
    expect(await segmentCount(id)).toBe(0);

    await world.db.exec("update usage_log set created_at = now() - interval '1 day'");
    expect(await progressOf(await advance(dadi, id))).toMatchObject({ status: "voicing" });
  });

  it("gives up on an episode that was left without its notes", async () => {
    const dadi = await startFamily();
    await addNote(world, dadi);
    const [episode] = await rows<{ id: string }>(
      world, "insert into episodes (family_id) values ($1) returning id", [dadi.familyId]);
    // Just made: the request that started it may still be adding the notes.
    expect(await progressOf(await advance(dadi, episode!.id))).toMatchObject({ status: "scripting" });
    await world.db.exec("update episodes set created_at = now() - interval '2 minutes', claimed_at = null");
    expect(await progressOf(await advance(dadi, episode!.id))).toMatchObject({ status: "failed" });
  });

  it("is only for the family that owns the episode", async () => {
    const { id } = await newEpisode(world);
    const stranger = await startFamily({}, "Iyer");
    expect((await advance(stranger, id)).status).toBe(404);
    expect((await advance(stranger, "nonsense")).status).toBe(404);
    expect(chats()).toHaveLength(0);
  });
});
