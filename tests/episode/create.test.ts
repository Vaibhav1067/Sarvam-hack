import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as create } from "@/app/api/episodes/route";
import { EpisodeProgressResponse } from "@/lib/contract";
import { call } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import { addNote, rows, startFamily, twoSpeakers, type Person } from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

const make = (who: Person, body?: unknown) => call(create, { cookie: who.cookie, body, method: "POST" });
const progressOf = async (response: Response) => EpisodeProgressResponse.parse(await response.json()).progress;
const notesOf = async (episodeId: string) =>
  (await rows<{ note_id: string }>(world, "select note_id from episode_notes where episode_id = $1", [episodeId]))
    .map((r) => r.note_id).sort();
const spent = async () =>
  (await rows<{ n: number }>(world,
    "select coalesce(sum(hits), 0)::int as n from rate_counters where key like 'episodeByFamily:%'"))[0]!.n;

async function familyWithNotes() {
  const { dadi, appa } = await twoSpeakers();
  const notes = [await addNote(world, dadi, { minutesAgo: 2 }), await addNote(world, appa)];
  return { dadi, appa, notes };
}

describe("starting an episode", () => {
  it("returns at once, without calling Sarvam", async () => {
    const { dadi, notes } = await familyWithNotes();
    const response = await make(dadi);
    expect(response.status).toBe(201);
    const progress = await progressOf(response);
    expect(progress).toMatchObject({ status: "scripting", done: 0, total: 0, failed: 0, readyLanguages: [] });
    expect(await notesOf(progress.id)).toEqual([...notes].sort());
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("needs a family cookie", async () => {
    expect((await call(create, { method: "POST" })).status).toBe(401);
  });

  it("takes the 6 newest ready notes that are not in an episode yet", async () => {
    const { dadi } = await twoSpeakers();
    const old = await addNote(world, dadi, { minutesAgo: 90 });
    const older = await addNote(world, dadi, { minutesAgo: 99 });
    const fresh = [];
    for (let i = 1; i <= 5; i++) fresh.push(await addNote(world, dadi, { minutesAgo: i }));
    await addNote(world, dadi, { status: "failed" });

    const first = await progressOf(await make(dadi));
    expect(await notesOf(first.id)).toEqual([...fresh, old].sort());

    await world.db.exec("update episodes set status = 'ready'");
    const another = await addNote(world, dadi);
    const second = await progressOf(await make(dadi, {}));
    expect(await notesOf(second.id)).toEqual([older, another].sort());
  });

  it("takes the notes that were chosen", async () => {
    const { dadi, notes } = await familyWithNotes();
    await addNote(world, dadi);
    const progress = await progressOf(await make(dadi, { noteIds: notes }));
    expect(await notesOf(progress.id)).toEqual([...notes].sort());
  });

  it.each([
    [0, /at least 2 new voice notes.*Record 2/],
    [1, /at least 2 new voice notes.*1 more/],
  ])("says what is missing when there are %i notes", async (count, message) => {
    const dadi = await startFamily();
    for (let i = 0; i < count; i++) await addNote(world, dadi);
    const response = await make(dadi);
    expect(response.status).toBe(409);
    expect((await response.json()).error).toMatchObject({ code: "conflict", message: expect.stringMatching(message) });
    expect(await rows(world, "select id from episodes")).toEqual([]);
    expect(await spent()).toBe(0);
  });

  it("refuses notes that are not ready, or the same note twice", async () => {
    const { dadi, notes } = await familyWithNotes();
    const failed = await addNote(world, dadi, { status: "failed" });
    expect((await make(dadi, { noteIds: [notes[0], failed] })).status).toBe(409);
    expect((await make(dadi, { noteIds: [notes[0], notes[0]] })).status).toBe(409);
    expect((await make(dadi, { noteIds: [notes[0]] })).status).toBe(400);
  });

  it("does not let a family use another family's notes", async () => {
    const { notes } = await familyWithNotes();
    const stranger = await startFamily({}, "Iyer");
    const response = await make(stranger, { noteIds: notes });
    expect(response.status).toBe(404);
    expect(await rows(world, "select id from episodes")).toEqual([]);
  });

  it("returns the episode already being made, and counts it only once", async () => {
    const { dadi, appa } = await familyWithNotes();
    const first = await progressOf(await make(dadi));
    const response = await make(appa);
    expect(response.status).toBe(200);
    expect((await progressOf(response)).id).toBe(first.id);
    expect(await spent()).toBe(1);
  });

  it("makes one episode when two people press the button together", async () => {
    const { dadi, appa } = await familyWithNotes();
    const responses = await Promise.all([make(dadi), make(appa)]);
    expect(responses.map((r) => r.status).sort()).toEqual([200, 201]);
    const [a, b] = await Promise.all(responses.map(progressOf));
    expect(a!.id).toBe(b!.id);
    expect(await rows(world, "select id from episodes")).toHaveLength(1);
    expect(await spent()).toBe(1);
  });

  it("stops at 6 episodes a day, leaving nothing half made", async () => {
    const { dadi, notes } = await familyWithNotes();
    for (let i = 0; i < 6; i++) {
      expect((await make(dadi, { noteIds: notes })).status).toBe(201);
      await world.db.exec("update episodes set status = 'ready'");
    }
    expect((await make(dadi, { noteIds: notes })).status).toBe(429);
    expect(await rows(world, "select id from episodes")).toHaveLength(6);
  });
});
