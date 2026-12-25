/** Language names as the voice agent writes them, and the codes the rest of the app uses. */
import type { Language } from "../contract";

const NAMES = {
  "hi-IN": "Hindi", "en-IN": "English", "ta-IN": "Tamil", "te-IN": "Telugu", "kn-IN": "Kannada",
  "mr-IN": "Marathi", "bn-IN": "Bengali", "gu-IN": "Gujarati", "pa-IN": "Punjabi",
} as const satisfies Record<Language, string>;

export type AgentLanguageName = (typeof NAMES)[Language];

export const agentLanguageName = (language: Language): AgentLanguageName => NAMES[language];

/** Also the languages an agent may hear that no member has chosen. */
const CODES = new Map<string, string>([
  ...Object.entries(NAMES).map(([code, name]) => [name, code] as const),
  ["Malayalam", "ml-IN"], ["Odia", "od-IN"], ["Assamese", "as-IN"], ["Sanskrit", "sa-IN"],
]);

export const codeForLanguageName = (name: string | null | undefined): string | null =>
  (name && CODES.get(name.trim())) || null;

const SCRIPTS: [RegExp, Language][] = [
  [/\p{Script=Devanagari}/u, "hi-IN"],
  [/\p{Script=Tamil}/u, "ta-IN"],
  [/\p{Script=Telugu}/u, "te-IN"],
  [/\p{Script=Kannada}/u, "kn-IN"],
  [/\p{Script=Bengali}/u, "bn-IN"],
  [/\p{Script=Gujarati}/u, "gu-IN"],
  [/\p{Script=Gurmukhi}/u, "pa-IN"],
  [/[a-z]/i, "en-IN"],
];

/**
 * The language a typed question is in. People often type in another language than the one
 * they listen in, so we go by the letters. "writer" settles Hindi against Marathi.
 */
export function languageOfText(text: string, writer: Language): Language {
  const found = SCRIPTS.find(([script]) => script.test(text))?.[1] ?? writer;
  return found === "hi-IN" && writer === "mr-IN" ? "mr-IN" : found;
}
