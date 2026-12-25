import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as create } from "@/app/api/episodes/route";
import { NotesResponse } from "@/lib/contract";
import { call } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import {
  addNote, advance, finish, newEpisode, progressOf, remove, rows, startFamily, twoSpeakers,
} from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

const count = async (table: string) => (await rows<{ n: number }>(world, `select count(*)::int as n from ${table}`))[0]!.n;
const files = () => [...world.supabase.files.keys()].map((key) => key.replace("ghar-audio/", "")).sort();

async function finished() {
  const episode = await newEpisode(world);
  await finish(episode.dadi, episode.id);
  return episode;
}

describe("deleting a note", () => {
  it("removes the episode it was in, and everything made from either", async () => {
    const { dadi, appa, notes: [dadiNote, appaNote] } = await finished();
    const response = await remove(dadi, dadiNote!);
    expect(response.status).toBe(200);
    expect(NotesResponse.parse(await response.json()).notes.map((n) => [n.id, n.isNew])).toEqual([[appaNote, true]]);

    for (const table of ["episodes", "episode_segments", "episode_notes"]) expect(await count(table)).toBe(0);
    expect(await rows(world, "select id from notes")).toEqual([{ id: appaNote }]);
    // What is left is Appa's: the recording and the speech made from their words alone.
    const cache = await rows<{ note_id: string; episode_id: string | null; audio_path: string | null }>(
      world, "select note_id, episode_id, audio_path from ai_cache");
    expect(cache.every((c) => c.note_id === appaNote && !c.episode_id)).toBe(true);
    expect(files()).toEqual([
      `notes/${appa.familyId}/${appaNote}.wav`, ...cache.flatMap((c) => c.audio_path ?? []),
    ].sort());
  });

  it("removes every episode that used it, and leaves the others", async () => {
    const { dadi, appa, notes, id } = await finished();
    const again = await progressOf(await call(create, { cookie: dadi.cookie, body: { noteIds: notes } }));
    await finish(dadi, again.id);
    const others = [await addNote(world, appa), await addNote(world, appa)];
    const kept = await progressOf(await call(create, { cookie: dadi.cookie, body: { noteIds: others } }));

    expect((await remove(dadi, notes[0]!)).status).toBe(200);
    expect(await rows(world, "select id from episodes")).toEqual([{ id: kept.id }]);
    expect(id).not.toBe(kept.id);
  });

  it("works for a note that was never in an episode", async () => {
    const dadi = await startFamily();
    const note = await addNote(world, dadi);
    expect((await remove(dadi, note)).status).toBe(200);
    expect(await count("notes")).toBe(0);
    expect(files()).toEqual([]);
  });

  it("is only for the person who recorded it", async () => {
    const { appa, notes } = await finished();
    const before = files();
    const response = await remove(appa, notes[0]!);
    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toBe("Only the person who recorded this note can delete it.");

    const stranger = await startFamily({}, "Iyer");
    expect((await remove(stranger, notes[0]!)).status).toBe(404);
    expect((await remove({ cookie: "" }, notes[0]!)).status).toBe(401);
    expect(await count("notes")).toBe(2);
    expect(await count("episodes")).toBe(1);
    expect(files()).toEqual(before);
  });

  it("lets anyone in the family delete a phone note, because its speaker has no app", async () => {
    const { dadi, appa } = await twoSpeakers();
    const note = await addNote(world, dadi, { phone: true });
    expect((await remove(await startFamily({}, "Iyer"), note)).status).toBe(404);
    expect((await remove(appa, note)).status).toBe(200);
    expect(await count("notes")).toBe(0);
  });

  it("can be tried again when storage fails, because files go before rows", async () => {
    const { dadi, notes } = await finished();
    const handle = world.supabase.handle;
    const spy = vi.spyOn(world.supabase, "handle").mockImplementation((request) =>
      request.method === "DELETE" && request.url.includes("/storage/")
        ? Promise.resolve(Response.json({ message: "down" }, { status: 500 })) : handle(request));
    expect((await remove(dadi, notes[0]!)).status).toBe(500);
    expect(await count("notes")).toBe(2);
    expect(await count("episodes")).toBe(1);

    spy.mockRestore();
    expect((await remove(dadi, notes[0]!)).status).toBe(200);
    expect(files().some((path) => path.includes(notes[0]!))).toBe(false);
    expect(await count("episodes")).toBe(0);
  });

  it.each([
    ["a piece is being voiced", "update episode_segments set status = 'working', claimed_at = now() where language = 'ta-IN' and position = 0",
      "update episode_segments set claimed_at = now() - interval '100 seconds' where status = 'working'"],
    ["the script is being written", "update episodes set claimed_at = now()",
      "update episodes set claimed_at = now() - interval '100 seconds'"],
  ])("stops new work and waits while %s", async (_, begin, age) => {
    const { dadi, notes, id } = await newEpisode(world);
    if (begin.includes("segments")) await progressOf(await advance(dadi, id));
    await world.db.exec(begin);
    world.sarvam.calls.length = 0;

    const response = await remove(dadi, notes[0]!);
    expect(response.status).toBe(409);
    expect((await response.json()).error.message).toMatch(/try again in a minute/);
    expect(await progressOf(await advance(dadi, id))).toMatchObject({ status: "failed" });
    expect(world.sarvam.calls).toHaveLength(0);

    await world.db.exec(age);
    expect((await remove(dadi, notes[0]!)).status).toBe(200);
    expect(await count("episodes")).toBe(0);
  });

  it("frees the family to make the next episode", async () => {
    const { dadi, notes } = await newEpisode(world);
    expect((await remove(dadi, notes[0]!)).status).toBe(200);
    await addNote(world, dadi);
    expect((await call(create, { cookie: dadi.cookie, method: "POST" })).status).toBe(201);
  });
});
