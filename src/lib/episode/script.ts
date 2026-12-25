import "server-only";
import { z } from "zod";
import { chatJson } from "../sarvam/chat";
import { SarvamError } from "../sarvam/errors";
import type { Scope } from "../sarvam/scope";
import { buildScriptRequest, SCRIPT_SCHEMA, SYSTEM_PROMPT, type ScriptNote, type ScriptRequest } from "./prompt";

/** The show in simple English, with real ids. Each listener's segments are made from it. */
export type Script = {
  title: string;
  intro: string;
  /** In the order they are played. */
  items: { noteId: string; hostLines: string[] }[];
  outro: string;
  callMemberId: string;
  callReason: string;
};

const Reply = z.object({
  title: z.string(),
  intro: z.string(),
  items: z.array(z.object({ note_id: z.string(), host_lines: z.array(z.string()).min(1).max(2) })),
  outro: z.string(),
  call_member_id: z.string(),
  call_reason: z.string(),
});

/** The prompt asks for 25 words. The model counts loosely, so a few more are fine. */
const LINE_WORDS = 32;
/** Short ids as the model might speak them: m1, M1, n2. One digit, so the M25 road stays. */
const ANY_ID = /\b[mMn][1-9]\b/g;

/** A problem with the reply, worded so that the model can fix it. */
class Unusable extends Error {}

/** Text to be said out loud: one line, names instead of ids, not empty and not long. */
function spoken(text: string, field: string, words: number, people: ScriptRequest["people"]): string {
  let said = text.replace(/\s+/g, " ").trim().replace(ANY_ID, (id) => {
    const person = people.get(id.toLowerCase());
    if (!person) throw new Unusable(`${field} speaks an id that was not given as a member`);
    return person.name;
  });
  for (const { name } of people.values()) said = said.split(`${name} (${name})`).join(name);

  if (!said) throw new Unusable(`${field} must not be empty`);
  if (said.split(" ").length > words || said.length > words * 12) {
    throw new Unusable(`${field} is too long, use at most ${Math.min(words, 25)} words`);
  }
  return said;
}

function toScript(reply: unknown, request: ScriptRequest): Script {
  if (reply === undefined) throw new Unusable("it was empty or not complete JSON");
  const parsed = Reply.safeParse(reply);
  if (!parsed.success) throw new Unusable("it did not have the fields and types that were asked for");
  const { title, intro, items, outro, call_member_id, call_reason } = parsed.data;
  const say = (text: string, field: string, words = LINE_WORDS) => spoken(text, field, words, request.people);

  const used = new Set(items.map((item) => item.note_id));
  if (items.length !== request.notes.size || used.size !== items.length || !items.every((i) => request.notes.has(i.note_id))) {
    throw new Unusable(`items must hold each of these note ids exactly once: ${[...request.notes.keys()].join(", ")}`);
  }
  const callee = request.people.get(call_member_id);
  if (!callee) throw new Unusable(`call_member_id must be one of: ${[...request.people.keys()].join(", ")}`);

  return {
    title: say(title, "title", 12),
    intro: say(intro, "intro", 45),
    items: items.map((item) => ({
      noteId: request.notes.get(item.note_id)!,
      hostLines: item.host_lines.map((line) => say(line, "a host line")),
    })),
    outro: say(outro, "outro", 45),
    callMemberId: callee.id,
    callReason: say(call_reason, "call_reason"),
  };
}

/** A short, warm show that needs no model. It repeats nothing from the notes. */
function templateScript(notes: ScriptNote[]): Script {
  const longestFirst = [...notes].sort((a, b) => b.english.length - a.english.length);
  const callee = longestFirst.find((note) => note.hasPhone) ?? longestFirst[0]!;
  const order = (index: number) => (index === 0 ? "First" : index === notes.length - 1 ? "And last" : "Next");
  const opening = (note: ScriptNote, index: number) =>
    `${order(index)}, ${note.fromLetter ? "something written, shared by" : "a voice note from"} ${note.name}.`;
  return {
    title: "News from home",
    intro: "Welcome to Ghar FM. Here is what the family has been saying.",
    items: notes.map((note, index) => ({ noteId: note.id, hostLines: [opening(note, index)] })),
    outro: "That is all from home today. Thank you for listening.",
    callMemberId: callee.memberId,
    callReason: `Give ${callee.name} a call and ask to hear more about ${callee.fromLetter ? "what they sent" : "that voice note"}.`,
  };
}

/** One answer from Sarvam, asked for once more if it cannot be used. Null if neither can. */
async function askSarvam(notes: ScriptNote[], scope: Scope): Promise<Script | null> {
  const request = buildScriptRequest(notes);
  let user = request.user;
  for (let attempt = 0; attempt < 2; attempt++) {
    const reply = await chatJson({ system: SYSTEM_PROMPT, user, schema: SCRIPT_SCHEMA, scope });
    try {
      return toScript(reply, request);
    } catch (error) {
      if (!(error instanceof Unusable)) throw error;
      console.warn(`Script reply not used: ${error.message}`);
      // The data stays first, unchanged. Problems never quote the reply.
      user = `${request.user}\n\nYour last reply could not be used: ${error.message}. Please answer again.`;
    }
  }
  return null;
}

/**
 * The script of an episode. The family always gets one: if the model cannot write it, we
 * do. Problems that pass with time, such as today's limit, are thrown so that it can be
 * written later.
 */
export async function writeScript(notes: ScriptNote[], scope: Scope): Promise<Script> {
  try {
    return (await askSarvam(notes, scope)) ?? templateScript(notes);
  } catch (error) {
    if (!(error instanceof SarvamError && error.kind === "bad_request")) throw error;
    console.warn(`Sarvam refused the script request (${error.status}). Using the plain script.`);
    return templateScript(notes);
  }
}
