/**
 * What Sarvam Cowork can ask of Ghar FM. Cowork plans the call: it finds a free time and writes it in the calendar.
 * We give it the words. It never gets the family's code or token, so it cannot reach a recording, locked or not.
 */
import { SITE } from "../lib/site";
import { hmac } from "@noble/hashes/hmac.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { fromText, toHex } from "../lib/bytes";
import { LANG_CODES, LANGS } from "../lib/languages";
import { gender, lang, words } from "./door";
import { hostScript } from "./host";
import { Refused, spell, translate } from "./sarvam";

const HOME = `${SITE}/home`;

/** Made from the server's own secret, so nothing has to be stored. It opens the two tools below and nothing else. */
function sign(family: string): string {
  const secret = process.env.SARVAM_API_KEY?.trim();
  if (!secret) throw new Refused("The server has no Sarvam key yet.", 503);
  return toHex(hmac(sha256, fromText(secret), fromText(`ghar-fm/cowork/v1/${family}`))).slice(0, 48);
}
export const coworkKey = (family: string) => `gharfm_${family.replace(/-/g, "")}_${sign(family)}`;

/** The family a key was made for. Null when we did not make it. */
export function familyOf(key: string): string | null {
  const [, id, mark] = /^gharfm_([0-9a-f]{32})_([0-9a-f]{48})$/.exec(key.trim()) ?? [];
  if (!id || !mark) return null;
  const family = id.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5"), right = sign(family);
  let wrong = 0;
  for (let i = 0; i < right.length; i++) wrong |= right.charCodeAt(i) ^ mark.charCodeAt(i);
  return wrong ? null : family;
}

type Args = Record<string, unknown>;
type Tool = { name: string; title: string; description: string; inputSchema: Record<string, unknown>; work: (args: Args) => Promise<Record<string, unknown>> };
const text = (description: string) => ({ type: "string", description });

const TOOLS: Tool[] = [
  {
    name: "plan_family_call",
    title: "Plan a call home",
    description: "Prepares a phone call to someone in the family: a title and note for a calendar event, and one friendly opening sentence in the language that person speaks, also spelled in English letters. Use it before you add a call to the calendar. It does not phone anybody.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["name", "language"],
      properties: {
        name: text("What the listener calls this person, such as Dadi"),
        language: { type: "string", enum: LANG_CODES, description: `The language that person speaks: ${LANG_CODES.map((code) => `${code} is ${LANGS[code].name}`).join(", ")}` },
        opening: text("The sentence to open the call with, in English. Leave it out for a friendly one."),
        speaker_gender: { type: "string", enum: ["female", "male"], description: "Of the person who will speak. Some languages need it." },
      },
    },
    work: async (args) => {
      const name = words(args.name, 24), to = lang(args.language), english = args.opening ? words(args.opening, 160) : "How are you? I was thinking of you.";
      const said = await translate(english, "en-IN", to, gender(args.speaker_gender)), sounds = await spell(said, to);
      return {
        event_title: `Call ${name}`, minutes: 15, language: LANGS[to].name, say: said, say_in_english_letters: sounds, meaning: english,
        event_note: `Open with: ${said}${sounds === said ? "" : `\n(${sounds})`}\nIt means: ${english}\nGhar FM: ${HOME}`,
      };
    },
  },
  {
    name: "write_family_show",
    title: "Write a family radio show",
    description: "Turns this week's news from the family into a short radio script: a title, the host's lines, and who to phone, why and with which question. Only pass on news the user gave you.",
    inputSchema: {
      type: "object", additionalProperties: false, required: ["notes"],
      properties: {
        notes: {
          type: "array", minItems: 1, maxItems: 8, description: "One for each person, in the order to be played",
          items: { type: "object", additionalProperties: false, required: ["name", "said"], properties: { name: text("What the listener calls this person"), said: text("Their news, in English") } },
        },
      },
    },
    work: async (args) => {
      const notes = (Array.isArray(args.notes) ? (args.notes as Args[]) : []).slice(0, 8).map((note) => ({ name: words(note?.name, 24), text: words(note?.said, 600), me: false }));
      const { title, intro, lines, outro, call, reason, opener } = await hostScript(notes);
      return { title, host: { intro, before_each_note: lines, outro }, phone: call, because: reason, ask_them: opener };
    },
  },
];

export const tools = () => TOOLS.map(({ work: _, ...tool }) => ({ ...tool, annotations: { readOnlyHint: true, destructiveHint: false } }));
export function toolNamed(name: unknown) {
  return TOOLS.find((tool) => tool.name === name);
}
