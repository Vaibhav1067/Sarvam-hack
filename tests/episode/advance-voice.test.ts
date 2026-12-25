import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { hostVoice, memberVoice } from "@/lib/sarvam/voices";
import { createWorld, type World } from "../helpers/world";
import { POST as create } from "@/app/api/episodes/route";
import { call } from "../helpers/api";
import {
  addNote, advance, callsTo, finish, join, newEpisode, progressOf, rows, segmentsOf, startFamily, WORDS,
} from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

/** A new episode whose script is written, ready to be voiced. */
async function scripted() {
  const episode = await newEpisode(world);
  await progressOf(await advance(episode.dadi, episode.id));
  world.sarvam.calls.length = 0;
  return episode;
}
const made = async (id: string) => (await segmentsOf(world, id)).filter((s) => s.status === "ready" && s.kind !== "original_voice");

describe("making audio", () => {
  it("makes one piece at a time, the listener's language first", async () => {
    const { dadi, id } = await scripted();
    const progress = await progressOf(await advance(dadi, id, { language: "ta-IN" }));
    expect(progress).toMatchObject({ status: "voicing", done: 5, total: 14, message: "Recorded the welcome for Tamil listeners" });
    expect((await made(id)).map((s) => [s.language, s.position])).toEqual([["ta-IN", 0]]);
    expect(callsTo(world, "/translate").map((c) => c.body.target_language_code)).toEqual(["ta-IN"]);
    expect(callsTo(world, "/text-to-speech").map((c) => c.body.speaker)).toEqual([hostVoice("ta-IN")]);
  });

  it("translates a person's words from their own language and speaks them in a matching voice", async () => {
    const { dadi, id } = await scripted();
    const messages: string[] = [];
    for (let i = 0; i < 4; i++) messages.push((await progressOf(await advance(dadi, id, { language: "ta-IN" }))).message);
    expect(messages.slice(1)).toEqual([
      "Introduced Dadi for Tamil listeners", "Translated Dadi for Tamil listeners", "Introduced Appa for Tamil listeners",
    ]);
    expect(callsTo(world, "/translate")[2]!.body).toMatchObject({
      input: WORDS["hi-IN"]!.transcript, source_language_code: "hi-IN", target_language_code: "ta-IN", speaker_gender: "Female",
    });
    expect(callsTo(world, "/text-to-speech")[2]!.body).toMatchObject({
      speaker: memberVoice("ta-IN", "female"), language_code: "ta-IN",
    });
    const [translated] = (await made(id)).filter((s) => s.kind === "translated_voice");
    expect(translated!.text).toBe(`[ta] ${WORDS["hi-IN"]!.transcript}`);
    expect(translated!.audio_path).toBeTruthy();
  });

  it("finishes as ready, with every piece made once", async () => {
    const { dadi, id } = await scripted();
    const progress = await finish(dadi, id);
    expect(progress).toMatchObject({
      status: "ready", done: 14, total: 14, failed: 0, readyLanguages: ["hi-IN", "ta-IN"], message: "Your episode is ready",
    });
    // 2 languages with 4 host pieces and 1 translation each.
    expect(callsTo(world, "/text-to-speech")).toHaveLength(10);
    expect(await progressOf(await advance(dadi, id))).toMatchObject({ status: "ready" });
    expect(callsTo(world, "/text-to-speech")).toHaveLength(10);
  });

  it("does not translate again for English listeners", async () => {
    const dadi = await startFamily();
    const meera = await join(dadi, { name: "Meera", relation: "Chithi", language: "en-IN" });
    await addNote(world, dadi, { minutesAgo: 2 });
    await addNote(world, dadi);
    const { id } = await progressOf(await call(create, { cookie: dadi.cookie, method: "POST" }));
    await progressOf(await advance(meera, id));
    world.sarvam.calls.length = 0;

    // The 6 pieces for the listener's own language come first.
    for (let i = 0; i < 6; i++) await progressOf(await advance(meera, id));
    expect((await made(id)).every((s) => s.language === "en-IN")).toBe(true);
    expect(callsTo(world, "/translate")).toHaveLength(0);
    expect(callsTo(world, "/text-to-speech").map((c) => c.body.text)).toContain(WORDS["hi-IN"]!.english);
  });

  it("speaks a phone note in its own language without translating it", async () => {
    const dadi = await startFamily();
    await addNote(world, dadi, { phone: true, minutesAgo: 2 });
    await addNote(world, dadi, { phone: true });
    const { id } = await progressOf(await call(create, { cookie: dadi.cookie, method: "POST" }));
    await finish(dadi, id);
    const spoken = (await segmentsOf(world, id)).filter((s) => s.kind === "translated_voice");
    expect(spoken.map((s) => [s.status, s.text])).toEqual([["ready", WORDS["hi-IN"]!.transcript], ["ready", WORDS["hi-IN"]!.transcript]]);
    expect((await segmentsOf(world, id)).some((s) => s.kind === "original_voice")).toBe(false);
    expect(callsTo(world, "/translate").map((c) => c.body.input)).not.toContain(WORDS["hi-IN"]!.transcript);
  });

  it("files a person's words under their note, and host lines under the episode", async () => {
    const { dadi, id, notes } = await scripted();
    await finish(dadi, id);
    const cached = await rows<{ kind: string; note_id: string | null; episode_id: string | null }>(
      world, "select kind, note_id, episode_id from ai_cache where kind <> 'chat'");
    const ofNotes = cached.filter((c) => c.note_id);
    expect(ofNotes.map((c) => c.note_id).sort()).toEqual([notes[0], notes[0], notes[1], notes[1]].sort());
    expect(cached.filter((c) => !c.note_id).every((c) => c.episode_id === id)).toBe(true);
  });

  it("never does the same piece twice when several people advance at once", async () => {
    const { dadi, appa, id } = await scripted();
    for (let round = 0; round < 4; round++) {
      await Promise.all([advance(dadi, id), advance(appa, id), advance(dadi, id)].map(async (r) => progressOf(await r)));
    }
    const segments = await segmentsOf(world, id);
    expect(segments.filter((s) => s.status === "ready")).toHaveLength(14);
    expect(segments.every((s) => s.attempts <= 1)).toBe(true);
    expect(callsTo(world, "/text-to-speech")).toHaveLength(10);
    expect(await progressOf(await advance(dadi, id))).toMatchObject({ status: "ready" });
  });
});

describe("what the person watching is told", () => {
  it("says translated when the note was in another language, even if the English was already made", async () => {
    const dadi = await startFamily();
    const meera = await join(dadi, { name: "Meera", relation: "Chithi", language: "en-IN" });
    await addNote(world, dadi, { minutesAgo: 2 });
    await addNote(world, dadi, { phone: true, language: "en-IN" });
    const { id } = await progressOf(await call(create, { cookie: dadi.cookie, method: "POST" }));
    await progressOf(await advance(meera, id));
    const messages: string[] = [];
    for (let i = 0; i < 5; i++) messages.push((await progressOf(await advance(meera, id))).message);
    expect(messages).toContain("Translated Dadi for English listeners");
    expect(messages).toContain("Gave Dadi a voice for English listeners");
  });
});
