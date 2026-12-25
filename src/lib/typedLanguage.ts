import type { Language } from "./contract";

const SCRIPTS: [RegExp, Language][] = [
  [/\p{Script=Devanagari}/u, "hi-IN"],
  [/\p{Script=Tamil}/u, "ta-IN"],
  [/\p{Script=Telugu}/u, "te-IN"],
  [/\p{Script=Kannada}/u, "kn-IN"],
  [/\p{Script=Bengali}/u, "bn-IN"],
  [/\p{Script=Gujarati}/u, "gu-IN"],
  [/\p{Script=Gurmukhi}/u, "pa-IN"],
  [/\p{Script=Malayalam}/u, "ml-IN"],
  [/\p{Script=Oriya}/u, "od-IN"],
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
