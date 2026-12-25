import "server-only";
import { z } from "zod";
import { chatJson } from "../sarvam/chat";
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
const ANY_ID = /\b([mM]|n)\d{1,2}\b/g;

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

/** Asks Sarvam for the show. A reply that cannot be used is asked for once more. */
export async function writeScript(notes: ScriptNote[], scope: Scope): Promise<Script> {
  const request = buildScriptRequest(notes);
  let user = request.user;
  for (let attempt = 0; ; attempt++) {
    const reply = await chatJson({ system: SYSTEM_PROMPT, user, schema: SCRIPT_SCHEMA, scope });
    try {
      return toScript(reply, request);
    } catch (error) {
      if (!(error instanceof Unusable) || attempt > 0) throw error;
      // The data stays first, unchanged. Problems never quote the reply.
      user = `${request.user}\n\nYour last reply could not be used: ${error.message}. Please answer again.`;
    }
  }
}
