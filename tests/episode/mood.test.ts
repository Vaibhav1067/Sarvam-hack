import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as createRoute } from "@/app/api/episodes/route";
import { findNote } from "@/lib/db/notes";
import { buildScriptRequest, type ScriptNote } from "@/lib/episode/prompt";
import { listenForWorry, moodOf } from "@/lib/server/notes";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { call } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import { addNote, advance, callsTo, progressOf, twoSpeakers, type Person } from "./helpers";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

const note = (change: Partial<ScriptNote>): ScriptNote => ({
  id: crypto.randomUUID(), memberId: "a", name: "Asha", relation: "Dadi",
  transcript: "Words", english: "Words", hasPhone: true, ...change,
});

const heard = async (speaker: Person, english: string) => {
  const id = await addNote(world, speaker, { english, transcript: english });
  const row = (await findNote(id, speaker.familyId))!;
  await listenForWorry(row);
  return row;
};

/** The notes the script writer was sent, after one step of a new episode. */
async function scripted(who: Person) {
  const { id } = await progressOf(await call(createRoute, { cookie: who.cookie, method: "POST" }));
  await progressOf(await advance(who, id));
  const messages = callsTo(world, "/v2/chat/completions")[0]!.body.messages as { content: string }[];
  return (JSON.parse(messages[1]!.content) as { notes: { english: string; mood?: string }[] }).notes;
}

describe("the mood of a note", () => {
  it("is sent with the note when it is known", () => {
    const sent = JSON.parse(buildScriptRequest([note({ mood: "sad or serious" }), note({})]).user);
    expect(sent.notes[0].mood).toBe("sad or serious");
    expect(sent.notes[1]).not.toHaveProperty("mood");
  });

  it("reaches the script writer", async () => {
    const { dadi, appa } = await twoSpeakers();
    await heard(dadi, "My old friend died and I am sad.");
    await heard(appa, "I am happy that the mango tree flowered.");
    const moods = Object.fromEntries((await scripted(dadi)).map((n) => [n.english, n.mood]));
    expect(moods).toEqual({
      "My old friend died and I am sad.": "sad or serious",
      "I am happy that the mango tree flowered.": "happy",
    });
    // The script step only looks up what was already asked.
    expect(callsTo(world, "/v2/systemone")).toHaveLength(2);
  });

  it("is sad or serious whenever the person was worried about", async () => {
    const { dadi } = await twoSpeakers();
    world.sarvam.override = ({ path }) => (path === "/v2/systemone" ? { body: { answers: {
      worried: { type: "noul", noul: 0.9 },
      mood: { type: "choice", choice: "happy", confidence: 1, probabilities: { happy: 1 } },
    } } } : undefined);
    expect(await moodOf(await heard(dadi, "I fell at the festival."))).toBe("sad or serious");
  });

  it("is left out when Prism never answered, and the script is still written", async () => {
    const { dadi, appa } = await twoSpeakers();
    world.sarvam.override = ({ path }) => (path === "/v2/systemone" ? sarvamError(402, "insufficient_quota_error") : undefined);
    await heard(dadi, "My old friend died.");
    await addNote(world, appa);
    const notes = await scripted(dadi);
    expect(notes).toHaveLength(2);
    for (const sent of notes) expect(sent).not.toHaveProperty("mood");
  });
});
