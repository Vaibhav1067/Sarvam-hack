import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as readRoute } from "@/app/api/episodes/[id]/route";
import { GET as list } from "@/app/api/episodes/route";
import { EpisodesResponse } from "@/lib/contract";
import { call } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import { advance, episodeOf, finish, join, newEpisode, progressOf, read, startFamily, WORDS } from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

async function finished() {
  const episode = await newEpisode(world);
  await finish(episode.dadi, episode.id);
  return episode;
}

describe("one episode", () => {
  it("is returned in the listener's own language, ready to play", async () => {
    const { dadi, appa, id } = await finished();
    const episode = await episodeOf(await read(appa, id));
    expect(episode).toMatchObject({ id, title: "Voices from home", status: "ready", language: "ta-IN", languages: ["hi-IN", "ta-IN"] });
    expect(episode.segments.map((s) => [s.position, s.kind, s.speakerName, s.audioLanguage, s.endMs])).toEqual([
      [0, "host", "Ghar FM", "ta-IN", null],
      [1, "host", "Ghar FM", "ta-IN", null],
      [2, "original_voice", "Asha", "hi-IN", 4_000],
      [3, "translated_voice", "Asha", "ta-IN", null],
      [4, "host", "Ghar FM", "ta-IN", null],
      [5, "original_voice", "Ravi", "ta-IN", null],
      [6, "outro", "Ghar FM", "ta-IN", null],
    ]);
    expect(episode.segments.every((s) => s.startMs === 0 && s.audioUrl)).toBe(true);
    expect(episode.segments[2]).toMatchObject({ memberId: dadi.id, text: WORDS["hi-IN"]!.transcript });
    expect(episode.segments[0]!.memberId).toBeNull();
    const audio = await fetch(episode.segments[3]!.audioUrl!);
    expect(audio.ok).toBe(true);
    expect((await audio.arrayBuffer()).byteLength).toBeGreaterThan(1_000);
  });

  it("ends with the reason to call, in the listener's language, and the number", async () => {
    const { dadi, appa, id } = await finished();
    expect((await episodeOf(await read(appa, id))).call).toEqual({
      memberId: dadi.id, name: "Asha", relation: "Dadi", phone: "+919876543210",
      reason: "[ta] Ask to hear the rest of the story.",
    });
    const meera = await join(dadi, { name: "Meera", relation: "Chithi", language: "en-IN" });
    // Made before Meera joined, so it is not in English. Hers falls back to the first language.
    expect((await episodeOf(await read(meera, id))).language).toBe("hi-IN");
  });

  it.each([
    ["hi-IN", "hi-IN"],
    ["en-IN", "ta-IN"],
    ["nonsense", "ta-IN"],
  ])("asked for %s by a Tamil listener, gives %s", async (asked, given) => {
    const { appa, id } = await finished();
    expect((await episodeOf(await read(appa, id, asked))).language).toBe(given);
  });

  it("shows the words of a piece that has no audio yet", async () => {
    const { appa, dadi, id } = await newEpisode(world);
    await progressOf(await advance(dadi, id));
    const episode = await episodeOf(await read(appa, id));
    expect(episode.status).toBe("voicing");
    const translated = episode.segments.find((s) => s.kind === "translated_voice")!;
    expect(translated).toMatchObject({ audioUrl: null, text: WORDS["hi-IN"]!.english });
    expect(episode.segments.find((s) => s.kind === "original_voice")!.audioUrl).toBeTruthy();
    expect(episode.call!.reason).toBe("Ask to hear the rest of the story.");
  });

  it("can be asked for before the script is written", async () => {
    const { appa, id } = await newEpisode(world);
    expect(await episodeOf(await read(appa, id))).toMatchObject({
      status: "scripting", language: "ta-IN", languages: [], segments: [], call: null,
    });
  });

  it("is only for the family that owns it", async () => {
    const { id } = await finished();
    const stranger = await startFamily({}, "Iyer");
    expect((await read(stranger, id)).status).toBe(404);
    expect((await read(stranger, "nonsense")).status).toBe(404);
    expect((await call(readRoute, {}, { id })).status).toBe(401);
  });
});

describe("the list of episodes", () => {
  const listed = async (cookie: string) =>
    EpisodesResponse.parse(await (await call(list, { cookie })).json()).episodes;

  it("is newest first and shows only this family's", async () => {
    const { dadi, id } = await finished();
    const other = await newEpisode(world);
    await world.db.query(
      "insert into episodes (family_id, created_at) values ($1, now() - interval '1 day')", [dadi.familyId]);
    const episodes = await listed(dadi.cookie);
    expect(episodes.map((e) => [e.title, e.status])).toEqual([["Voices from home", "ready"], [null, "scripting"]]);
    expect(episodes[0]!.id).toBe(id);
    expect(episodes.map((e) => e.id)).not.toContain(other.id);
  });

  it("needs a family cookie", async () => {
    expect((await call(list, {})).status).toBe(401);
  });
});
