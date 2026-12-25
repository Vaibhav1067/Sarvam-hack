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
