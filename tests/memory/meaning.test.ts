import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as ask } from "@/app/api/stories/route";
import { StoryResponse } from "@/lib/contract";
import { listNotes } from "@/lib/db/notes";
import { chat, sarvamError, type SarvamCall } from "../../scripts/offline/fake-sarvam";
import { call, createFamily, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

const TRAIN = "We were both on the wedding train to Jaipur.";
const QUESTION = "How did they meet?";

type Family = Awaited<ReturnType<typeof createFamily>>;

async function addNote(family: Family, english: string, daysAgo = 0) {
  const { rows } = await world.db.query<{ id: string }>(
    `insert into notes (family_id, member_id, source, status, transcript, transcript_en, language_code, created_at)
     values ($1, $2, 'recording', 'ready', $3, $3, 'en-IN', now() - make_interval(days => $4)) returning id`,
    [family.data.family.id, family.data.me.id, english, daysAgo]);
  return rows[0]!.id;
}

/** An old story about how two people met, buried under twenty newer notes. */
async function busyFamily() {
  const family = await createFamily("Rao", person({ language: "en-IN" }));
  const train = await addNote(family, TRAIN, 40);
  for (let i = 1; i <= 20; i++) await addNote(family, `Today was day ${i} of the holidays.`, i);
  return { family, train };
}

/** A fake that knows that the question and the train story are about the same thing. */
const axis = (at: number) => Array.from({ length: 768 }, (_, i) => (i === at ? 1 : 0));
function understand(also?: (call: SarvamCall) => ReturnType<typeof sarvamError> | undefined) {
  world.sarvam.override = (sarvamCall) => {
    const failed = also?.(sarvamCall);
    if (failed) return failed;
    if (sarvamCall.path === "/v2/embeddings") {
      const input = sarvamCall.body.input as string[];
      return { body: {
        data: input.map((text, index) => ({ index, embedding: axis(/meet|wedding train/.test(text) ? 0 : 1) })),
        usage: { total_tokens: 100 },
      } };
    }
    if (sarvamCall.path === "/v2/chat/completions") {
      return { body: chat({ found: false, answer: "", note_ids: [], ask_member_id: "" }) };
    }
    return undefined;
  };
}

const askQuestion = async (family: Family, question = QUESTION) =>
  StoryResponse.parse(await (await call(ask, { cookie: family.cookie, body: { question } })).json());
const callsTo = (path: string) => world.sarvam.calls.filter((c) => c.path === path);
function notesSent(): string[] {
  const messages = callsTo("/v2/chat/completions").at(-1)!.body.messages as { role: string; content: string }[];
  return (JSON.parse(messages[1]!.content) as { notes: { text: string }[] }).notes.map((n) => n.text);
}
const vectors = async () => (await world.db.query("select 1 from notes where embedding is not null")).rows.length;

describe("finding a story by meaning", () => {
  it("sends an old story that shares no word with the question", async () => {
    const { family } = await busyFamily();
    understand();
    await askQuestion(family);
    expect(notesSent()[0]).toBe(TRAIN);
    expect(notesSent()).toHaveLength(14);
    expect(notesSent()).toContain("Today was day 1 of the holidays.");
  });

  it("works out all missing vectors with the question in one request, once", async () => {
    const { family } = await busyFamily();
    understand();
    await askQuestion(family);
    expect(callsTo("/v2/embeddings")).toHaveLength(1);
    const input = callsTo("/v2/embeddings")[0]!.body.input as string[];
    expect(input[0]).toBe(`task: search result | query: ${QUESTION}`);
    expect(input).toHaveLength(22);
    expect(input).toContain(`title: none | text: ${TRAIN}`);
    expect(await vectors()).toBe(21);

    await askQuestion(family);
    expect(callsTo("/v2/embeddings")).toHaveLength(2);
    expect(callsTo("/v2/embeddings")[1]!.body.input).toEqual([`task: search result | query: ${QUESTION}`]);
  });

  it("gives word matches and meaning matches turns", async () => {
    const { family } = await busyFamily();
    await addNote(family, "I will meet the doctor.", 50);
    await addNote(family, "Dada plays chess where old friends meet.", 60);
    understand((c) => (c.path === "/v2/embeddings"
      ? { status: 200, body: { data: (c.body.input as string[]).map((text, index) => ({ index, embedding: axis(/query:|wedding train/.test(text) ? 0 : 1) })) } }
      : undefined));
    await askQuestion(family);
    expect(notesSent().slice(0, 3)).toContain(TRAIN);
    expect(notesSent().slice(0, 3)).toContain("I will meet the doctor.");
  });

  it.each<[string, (call: SarvamCall) => ReturnType<typeof sarvamError> | undefined]>([
    ["are refused", (c) => (c.path === "/v2/embeddings" ? sarvamError(404, "not_found_error") : undefined)],
    ["answer nonsense", (c) => (c.path === "/v2/embeddings" ? { body: { data: "no" } } : undefined)],
  ])("searches by words and date as before when embeddings %s", async (_, also) => {
    const { family } = await busyFamily();
    understand(also);
    await askQuestion(family, "Who was on the wedding train?");
    expect(notesSent()).toHaveLength(14);
    expect(notesSent()[0]).toBe(TRAIN);

    await askQuestion(family);
    expect(notesSent()).not.toContain(TRAIN);
  });

  it("does not pay for vectors when every note is sent anyway", async () => {
    const family = await createFamily("Rao", person({ language: "en-IN" }));
    await addNote(family, TRAIN);
    understand();
    await askQuestion(family);
    expect(callsTo("/v2/embeddings")).toHaveLength(0);
  });

  it("does not load vectors with the list of notes", async () => {
    const { family } = await busyFamily();
    understand();
    await askQuestion(family);
    const [first] = await listNotes(family.data.family.id, 1);
    expect(first).not.toHaveProperty("embedding");
    expect(first).toHaveProperty("transcript_en");
  });
});
