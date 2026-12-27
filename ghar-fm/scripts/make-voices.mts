/**
 * Speaks the sample show in every listening language, once, with Sarvam Bulbul, so that the demo starts at once and spends
 * nothing. The words come from src/words, which make-words.mts writes. A file that exists is kept.
 * Run: npx tsx --env-file=.env scripts/make-voices.mts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fromBase64 } from "../src/lib/bytes";
import type { Gender, Lang } from "../src/lib/languages";
import { LANG_CODES } from "../src/lib/languages";
import { mp3Seconds, speak } from "../src/server/sarvam";

const SCRIPT = ["You're listening to Ghar FM, the Sharma family's own station.", "First, from Dadi's kitchen.", "Next, a brand new cook.", "And now, Rupa Mashi.", "That was our show. Dadi has a question for you, and she is free now. Give her a call!"];
const ITEMS: { name: string; lang: Lang; who: Gender; en: string }[] = [
  { name: "dadi", lang: "hi-IN", who: "female", en: "Today I made carrot pickle, just the way your grandfather liked it." },
  { name: "kavin", lang: "ta-IN", who: "male", en: "Dadi, I made sambar for the first time today. A little too much salt!" },
  { name: "rupa", lang: "bn-IN", who: "female", en: "It is very cold today. I am sitting alone, having my tea." },
];
type Line = { file: string; lang: Lang; who: "host" | Gender; text: string };
const langs = LANG_CODES.filter((code) => code !== "en-IN"), plan = langs.map((lang) => {
  const words = JSON.parse(readFileSync(`src/words/${lang}.json`, "utf8")) as Record<string, string>, folder = `assets/audio/${lang}`;
  const line = (name: string, who: Line["who"], en: string): Line => { const text = words[en]; if (!text) throw new Error(`${lang} misses: ${en}`); return { file: `${folder}/${name}.mp3`, lang, who, text }; };
  mkdirSync(folder, { recursive: true });
  // Whoever speaks this language already is heard with their own voice.
  return { lang, host: SCRIPT.map((en, i) => line(`host-${i}`, "host", en)), items: ITEMS.map((item) => (item.lang === lang ? null : line(item.name, item.who, item.en))) };
});
const todo = plan.flatMap(({ host, items }) => [...host, ...items]).filter((line): line is Line => !!line && !existsSync(line.file));
await Promise.all(Array.from({ length: 5 }, async () => { for (let line = todo.shift(); line; line = todo.shift()) writeFileSync(line.file, fromBase64((await speak(line.text, line.lang, line.who)).audio)); }));
const row = (line: Line | null) => (line ? `{ src: require("../../${line.file}") as number, secs: ${mp3Seconds(new Uint8Array(readFileSync(line.file)))}, text: ${JSON.stringify(line.text)} }` : "null");
writeFileSync("src/lib/voices.ts", `/** Written by scripts/make-voices.mts. The sample show in every listening language, spoken by Sarvam Bulbul. */
import type { Lang } from "./languages";

type Line = { src: number; secs: number; text: string };
export const VOICES: Partial<Record<Lang, { host: Line[]; items: (Line | null)[] }>> = {
${plan.map(({ lang, host, items }) => `  "${lang}": {\n    host: [\n${host.map((line) => `      ${row(line)},`).join("\n")}\n    ],\n    items: [\n${items.map((line) => `      ${row(line)},`).join("\n")}\n    ],\n  },`).join("\n")}
};
`);
