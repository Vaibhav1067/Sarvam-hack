import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { writeScript } from "@/lib/episode/script";
import type { ScriptNote } from "@/lib/episode/prompt";
import type { Scope } from "@/lib/sarvam/scope";
import { chat } from "../../scripts/offline/fake-sarvam";
import { createWorld, type World } from "../helpers/world";

let world: World;
let scope: Scope;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  const family = await world.db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Rao', 'CODE') returning id");
  const familyId = family.rows[0]!.id;
  const episode = await world.db.query<{ id: string }>(
    "insert into episodes (family_id) values ($1) returning id", [familyId]);
  scope = { familyId, episodeId: episode.rows[0]!.id };
});

const DADI = "3f0c8a52-6a39-4f0b-9d5e-1a2b3c4d5e6f";
const APPA = "8d1b2c3a-4e5f-4a6b-8c9d-0e1f2a3b4c5d";
const NOTES: ScriptNote[] = [
  { id: "note-a", memberId: DADI, name: "Asha", relation: "Dadi", transcript: "आम", english: "I made pickle.", hasPhone: true },
  { id: "note-b", memberId: APPA, name: "Ravi", relation: "Appa", transcript: "ஆம்", english: "My train was late.", hasPhone: false },
];

const reply = (change: Record<string, unknown> = {}) => ({
  title: "Pickle and trains",
  intro: "Welcome home, everyone.",
  items: [
    { note_id: "n2", host_lines: ["m2 had a long wait."] },
    { note_id: "n1", host_lines: ["Now to the kitchen.", "M1 has news for m2."] },
  ],
  outro: "Goodbye from all of us.",
  call_member_id: "m1",
  call_reason: "Ask m1 about the pickle.",
  ...change,
});

/** Answers each chat call with the next reply. */
function answers(...replies: unknown[]) {
  let turn = 0;
  world.sarvam.override = ({ path }) =>
    path === "/v2/chat/completions" ? { body: chat(replies[Math.min(turn++, replies.length - 1)]) } : undefined;
}
const sent = () => world.sarvam.calls.map(
  (c) => (c.body.messages as { role: string; content: string }[]).at(-1)!.content);

describe("a good reply", () => {
  it("is returned with real ids, and names where the ids were spoken", async () => {
    answers(reply());
    expect(await writeScript(NOTES, scope)).toEqual({
      title: "Pickle and trains",
      intro: "Welcome home, everyone.",
      items: [
        { noteId: "note-b", hostLines: ["Ravi had a long wait."] },
        { noteId: "note-a", hostLines: ["Now to the kitchen.", "Asha has news for Ravi."] },
      ],
      outro: "Goodbye from all of us.",
      callMemberId: DADI,
      callReason: "Ask Asha about the pickle.",
    });
  });

  it("does not say a name twice when the model adds the id after it", async () => {
    answers(reply({ call_reason: "Ask Asha (m1) about the pickle." }));
    expect((await writeScript(NOTES, scope)).callReason).toBe("Ask Asha about the pickle.");
  });

  it("allows a line of 32 words, because the model counts loosely", async () => {
    answers(reply({ outro: Array(32).fill("home").join(" ") }));
    expect((await writeScript(NOTES, scope)).title).toBe("Pickle and trains");
    expect(world.sarvam.calls).toHaveLength(1);
  });
});

const items = (...ids: string[]) => ids.map((note_id) => ({ note_id, host_lines: ["Listen."] }));

describe("a reply that cannot be used", () => {
  it.each([
    ["cut off JSON", "{\"title\": \"Pick", /not complete JSON/],
    ["a missing field", reply({ outro: undefined }), /fields/],
    ["a note left out", reply({ items: items("n1") }), /exactly once/],
    ["a note used twice", reply({ items: items("n1", "n1") }), /exactly once/],
    ["a note that does not exist", reply({ items: items("n1", "n9") }), /exactly once/],
    ["an extra item", reply({ items: items("n1", "n2", "n2") }), /exactly once/],
    ["an unknown person to call", reply({ call_member_id: "m7" }), /call_member_id/],
    ["an unknown id spoken aloud", reply({ intro: "Hello m7." }), /intro speaks an id/],
    ["a note id spoken aloud", reply({ intro: "Here is n1." }), /intro speaks an id/],
    ["a very long line", reply({ items: [{ note_id: "n1", host_lines: [Array(33).fill("so").join(" ")] }, ...items("n2")] }), /too long/],
    ["three host lines", reply({ items: [{ note_id: "n1", host_lines: ["a", "b", "c"] }, ...items("n2")] }), /fields/],
    ["an empty title", reply({ title: "  " }), /title must not be empty/],
    ["a rambling call reason", reply({ call_reason: Array(40).fill("so").join(" ") }), /call_reason is too long/],
  ])("is asked for once more after %s", async (_, bad, problem) => {
    answers(bad, reply());
    expect((await writeScript(NOTES, scope)).title).toBe("Pickle and trains");
    const [first, second] = sent();
    expect(sent()).toHaveLength(2);
    expect(second!.startsWith(first!)).toBe(true);
    expect(second!.slice(first!.length)).toMatch(problem);
  });
});
