import type { Language } from "../contract";

const SCRIPTS: [RegExp, Language][] = [
  [/\p{Script=Tamil}/u, "ta-IN"],
  [/\p{Script=Telugu}/u, "te-IN"],
  [/\p{Script=Kannada}/u, "kn-IN"],
  [/\p{Script=Bengali}/u, "bn-IN"],
  [/\p{Script=Gujarati}/u, "gu-IN"],
  [/\p{Script=Gurmukhi}/u, "pa-IN"],
];

/**
 * The language of typed text, from its letters. Hindi and Marathi share one script, so the
 * writer's own language decides between them. Latin letters count as English.
 */
export function writtenLanguage(text: string, writer: Language): Language {
  const match = SCRIPTS.find(([script]) => script.test(text));
  if (match) return match[1];
  if (/\p{Script=Devanagari}/u.test(text)) return writer === "mr-IN" ? "mr-IN" : "hi-IN";
  return "en-IN";
}
