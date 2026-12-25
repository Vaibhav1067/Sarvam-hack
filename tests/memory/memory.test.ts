import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { POST as suggest } from "@/app/api/questions/route";
import { POST as ask } from "@/app/api/stories/route";
import { QuestionResponse, StoryResponse } from "@/lib/contract";
import { chat } from "../../scripts/offline/fake-sarvam";
import { call, createFamily, joinFamily, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

type Family = Awaited<ReturnType<typeof createFamily>>;

async function addNote(family: Family, english: string, status = "ready") {
  const { rows } = await world.db.query<{ id: string }>(
    `insert into notes (family_id, member_id, source, status, transcript, transcript_en, language_code, audio_path)
     values ($1, $2, 'recording', $4, $3, $3, 'en-IN', 'notes/x.mp3') returning id`,
    [family.data.family.id, family.data.me.id, english, status]);
  return rows[0]!.id;
}
const chatCalls = () => world.sarvam.calls.filter((c) => c.path === "/v2/chat/completions");
const sentToChat = () => JSON.stringify(chatCalls().map((c) => c.body.messages));
const answerWith = (content: unknown) => {
  world.sarvam.override = ({ path }) => (path === "/v2/chat/completions" ? { body: chat(content) } : undefined);
};
const askQuestion = async (cookie: string, question = "How did Dadi meet Dada?") => {
  const response = await call(ask, { cookie, body: { question } });
  return StoryResponse.parse(await response.json());
};
const english = () => createFamily("Rao", person({ language: "en-IN" }));

describe("asking about family stories", () => {
  it("answers from the notes and links to them", async () => {
    const family = await english();
    const id = await addNote(family, "I met your grandfather at a wedding in Jaipur.");
    answerWith({ found: true, answer: "They met at a wedding in Jaipur.", note_ids: ["n1"], ask_member_id: "" });
    const story = await askQuestion(family.cookie);
    expect(story).toMatchObject({ found: true, answer: "They met at a wedding in Jaipur." });
    expect(story.sources.map((s) => [s.noteId, s.speakerName])).toEqual([[id, "Asha"]]);
  });

  it("never sends another family's stories to the model", async () => {
    const rao = await english();
    const iyer = await createFamily("Iyer", person({ language: "en-IN", name: "Leela" }));
    await addNote(rao, "I met your grandfather in Jaipur.");
    await addNote(iyer, "I met your grandfather in Madurai.");
    answerWith({ found: false, answer: "", note_ids: [], ask_member_id: "m1" });
    await askQuestion(rao.cookie, "Where did you meet grandfather?");
    expect(sentToChat()).toContain("Jaipur");
    expect(sentToChat()).not.toMatch(/Madurai|Leela|Iyer/);
  });

  it("suggests someone else to ask when the notes do not know", async () => {
    const dadi = await english();
    const kavin = await joinFamily(dadi.data.family.inviteCode, person({ name: "Kavin", language: "en-IN" }));
    await addNote(dadi, "Today I made mango pickle.");
    answerWith({ found: false, answer: "", note_ids: [], ask_member_id: "m1" });
    const story = await askQuestion(kavin.cookie);
    expect(story).toMatchObject({ found: false, sources: [], askMemberId: dadi.data.me.id });
    expect(story.answer).toMatch(/do not/);
  });

  it("never suggests asking yourself", async () => {
    const family = await english();
    await addNote(family, "Today I made mango pickle.");
    answerWith({ found: false, answer: "", note_ids: [], ask_member_id: "m1" });
    expect((await askQuestion(family.cookie)).askMemberId).toBeNull();
  });

  it("does not trust an answer that names no real note", async () => {
    const family = await english();
    await addNote(family, "Today I made mango pickle.");
    answerWith({ found: true, answer: "They met on the moon.", note_ids: ["n9"], ask_member_id: "" });
    const story = await askQuestion(family.cookie);
    expect(story.found).toBe(false);
    expect(story.answer).not.toMatch(/moon/);
  });

  it("does not pay when the family has no stories yet", async () => {
    const family = await english();
    expect((await askQuestion(family.cookie)).found).toBe(false);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("answers in the listener's language, and reads a question in their script", async () => {
    const family = await createFamily("Rao", person({ language: "ta-IN" }));
    await addNote(family, "I met your grandfather at a wedding in Jaipur.");
    answerWith({ found: true, answer: "At a wedding.", note_ids: ["n1"], ask_member_id: "" });
    expect((await askQuestion(family.cookie, "பாட்டி தாத்தாவை எங்கே சந்தித்தார்?")).answer).toBe("[ta] At a wedding.");
    expect(world.sarvam.calls[0]!.body).toMatchObject({ source_language_code: "ta-IN", target_language_code: "en-IN" });
  });

  it("shows the source in the listener's language", async () => {
    const family = await createFamily("Rao", person({ language: "ta-IN" }));
    await addNote(family, "I met your grandfather in Jaipur.");
    answerWith({ found: true, answer: "In Jaipur.", note_ids: ["n1"], ask_member_id: "" });
    expect((await askQuestion(family.cookie)).sources[0]!.text).toBe("[ta] I met your grandfather in Jaipur.");
  });

  it("keeps nothing that outlives a deleted note", async () => {
    const family = await createFamily("Rao", person({ language: "ta-IN" }));
    await addNote(family, "I met your grandfather in Jaipur.");
    answerWith({ found: true, answer: "In Jaipur.", note_ids: ["n1"], ask_member_id: "" });
    await askQuestion(family.cookie);
    await world.db.query("delete from notes");
    expect((await world.db.query("select * from ai_cache")).rows).toEqual([]);
  });
});

describe("suggesting a question", () => {
  const suggestFor = async (cookie: string, memberId: string) => call(suggest, { cookie, body: { memberId } });

  it("asks for more of a story they started", async () => {
    const family = await english();
    await addNote(family, "One day I will tell you about the train to Jaipur.");
    answerWith({ question: "What happened on the train to Jaipur?" });
    const { question } = QuestionResponse.parse(await (await suggestFor(family.cookie, family.data.me.id)).json());
    expect(question).toBe("What happened on the train to Jaipur?");
  });

  it("uses a simple question, for free, when there are no notes", async () => {
    const family = await english();
    const { question } = QuestionResponse.parse(await (await suggestFor(family.cookie, family.data.me.id)).json());
    expect(question).toMatch(/\?$/);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("falls back to a simple question when the model gives nothing useful", async () => {
    const family = await english();
    await addNote(family, "Hello.");
    answerWith("not json");
    const { question } = QuestionResponse.parse(await (await suggestFor(family.cookie, family.data.me.id)).json());
    expect(question).toMatch(/\?$/);
  });

  it("does not know members of another family", async () => {
    const rao = await english();
    const kavin = await joinFamily((await createFamily("Iyer")).data.family.inviteCode, person({ name: "Kavin" }));
    expect((await suggestFor(rao.cookie, kavin.data.me.id)).status).toBe(404);
  });
});
