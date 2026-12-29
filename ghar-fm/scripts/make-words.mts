/**
 * Puts the app's own words in every language, with Sarvam 105B. It reads the texts out of the source code, asks only for
 * the ones a language does not have yet, and keeps what a person corrected by hand.
 * Run: npx tsx --env-file=.env scripts/make-words.mts [--check] [hi-IN ta-IN ...]
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import ts from "typescript";
import { LANG_CODES, LANGS, type Lang } from "../src/lib/languages";
import { write } from "../src/server/sarvam";

const NOT_WORDS = /(server.(cowork|prism|host)|cowork\+api|clips|voices|skins|theme|glass|bank|bytes|vault|words|key|solid|\+html)\.tsx?$/;
/** Texts that are put together while the app runs, so they stand nowhere in one piece. */
const EXTRA = ["The pickle", "My exams", "Food, obviously", "Nothing much", "another language", "This week", "Free now", "the family", "Show {0}", "and one for {0}", "one show a week", ...["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sept", "Oct", "Nov", "Dec"].map((month) => `{0} ${month}`)];

const found = new Map<string, string>();
const add = (raw: string, file: string) => {
  const text = raw.replace(/&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(), bare = text.replace(/\{\d\}/g, "").trim();
  if (!/[A-Za-z]{2}/.test(bare) || !/^[A-Z“{0-9]/.test(text) || /px |rgba|:\/\/|_|=|[a-z]\/|\/[a-z]|^[A-Z-]+$|^-|deg$|^[A-Z][a-zA-Z]+-|^\{0\}(-\w+| and \{1\})$|^\d+ [A-Z]|^(Female|Male|That was|This is only|Someone|Escape|Arrow\w+|Saaras|Mayura|Prism|Bulbul|Cowork|Token Factory|Dictate|Document AI|Content Studio|Voice Agents|Sarvam 105B)$|^U\+|side \{|^Here is an old|^Haan Dadi|^Ghar FM$|show 1$|^M\{|^M\d|^(Storage|AbortError)$|^BlockBlob|ABCD/.test(text)) return;
  if (!found.has(text)) found.set(text, basename(file));
};
const whole = (node: ts.StringLiteralLike | ts.TemplateExpression) => (ts.isStringLiteralLike(node) ? node.text : node.head.text + node.templateSpans.map((span, i) => `{${i}}${span.literal.text}`).join(""));
function read(file: string) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isJsxElement(node)) {
      let slot = 0, words = false, plain = true;
      const parts = node.children.map((child) => {
        if (ts.isJsxText(child)) { if (child.text.trim()) words = true; return child.text.includes("\n") ? child.text.trim() : child.text; }
        if (ts.isJsxExpression(child)) return child.expression ? `{${slot++}}` : "";
        plain = false;
        return "";
      });
      if (words && plain) add(parts.join(""), file);
    }
    if (ts.isStringLiteralLike(node) || ts.isTemplateExpression(node)) add(whole(node), file);
    ts.forEachChild(node, visit);
  };
  visit(source);
}
const walk = (folder: string): void => { for (const name of readdirSync(folder)) { const path = join(folder, name); if (statSync(path).isDirectory()) walk(path); else if (/\.tsx?$/.test(name) && !NOT_WORDS.test(path)) read(path); } };
walk("src");
for (const text of EXTRA) if (!found.has(text)) found.set(text, "extra");
const KEYS = [...found.keys()];

const rules = (lang: Lang) => `You translate the words of a phone app into ${LANGS[lang].name}, for real families: grandparents and grandchildren.

The app is Ghar FM. Everyone in a family records a short voice note. The app makes one radio show from them, on a cassette tape. Side A has their real voices, side B the same words in the listener's language. After the show it says who to phone, and why.

- Write the way people in a warm family speak today: short, simple, respectful (the polite "you"). Everyday English loanwords such as phone, app, photo, video, show, demo, radio are fine, in ${LANGS[lang].name} script.
- Write everything in ${LANGS[lang].name} script. Only these stay in Latin letters: Ghar FM, Sarvam, Sarvam Voice Agents, Cowork, MCP, API, and the names of products (Saaras, Mayura, Prism, Sarvam 105B, Bulbul, Token Factory, Dictate, Document AI, Content Studio, Voice Agents).
- Buttons and labels must be as short as the English. A tab called Home, Shows, Question or Family gets one short word.
- "Show" as a noun is a radio show, never "to show" or a display. "Note" is a voice note. "Flip" turns the cassette over. "Player" is a cassette player. "Free" means free to talk, not free of cost. "Call" is a phone call.
- {0} and {1} are filled in later with a name, a number or a language. Keep each one exactly once and put it where the grammar needs it. Do not attach endings that only fit some words.
- Dadi, Kavin, Rupa Mashi, Ravi Chacha, Meera, Dadaji, Ramesh and Runner (the little yellow cassette that shows people around) are names: write them by sound in ${LANGS[lang].name} script. "Dadi" may also mean the sample grandmother; keep it as a name.
- Do not decide whether the user is a man or a woman when the language lets you avoid it.
- Translate the meaning, not word by word. No notes, no quotes that are not in the English.

Most items also show the Hindi text, which a person checked. Use it to understand what is meant, and to see how short and how polite it should be. Do not copy Hindi words that ${LANGS[lang].name} does not use.

Each item has a number. Answer with the same numbers.`;
const SCRIPT: Record<string, RegExp> = {
  "hi-IN": /[\u0900-\u097F]/, "mr-IN": /[\u0900-\u097F]/, "ta-IN": /[\u0B80-\u0BFF]/, "bn-IN": /[\u0980-\u09FF]/, "te-IN": /[\u0C00-\u0C7F]/, "gu-IN": /[\u0A80-\u0AFF]/,
  "kn-IN": /[\u0C80-\u0CFF]/, "ml-IN": /[\u0D00-\u0D7F]/, "pa-IN": /[\u0A00-\u0A7F]/, "od-IN": /[\u0B00-\u0B7F]/,
};
/** Written by hand. It shows the model what each text means. */
const HINDI = JSON.parse(readFileSync("src/words/hi-IN.json", "utf8")) as Record<string, string>;
const slots = (text: string) => (text.match(/\{\d\}/g) ?? []).sort().join();
const LATIN = /Voice Agents|JPEG|PNG|one shared key for everyone|key|Ghar FM|Sarvam|Cowork|Custom|Add|MCP|API key|API|indus\.sarvam\.ai|Connectors|FM/g;
const good = (key: string, text: unknown, lang: Lang): text is string =>
  typeof text === "string" && !!text.trim() && slots(key) === slots(text) && (SCRIPT[lang]!.test(text) || key === "Ghar FM") && !/[A-Za-z]{3}|'s/.test(text.replace(LATIN, "")) && text.length < key.length * 2.6 + 24;

const args = process.argv.slice(2), langs = (args.filter((arg) => arg.endsWith("-IN")) as Lang[]).concat(args.some((arg) => arg.endsWith("-IN")) ? [] : LANG_CODES.filter((code) => code !== "en-IN"));
const jobs: (() => Promise<void>)[] = [], books = new Map<Lang, Record<string, string>>();
/** Corrected after reading. It always wins over the model. */
const FIXED = JSON.parse(readFileSync("src/words/fixed.json", "utf8")) as Partial<Record<Lang, Record<string, string>>>;
const save = (lang: Lang) => writeFileSync(`src/words/${lang}.json`, `${JSON.stringify(Object.fromEntries(KEYS.flatMap((key) => (books.get(lang)![key] ? [[key, books.get(lang)![key]]] : []))), null, 1)}\n`);
for (const lang of langs) {
  const file = `src/words/${lang}.json`, words: Record<string, string> = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  // An item number that the model left in front, or letters of Hindi where they do not belong, are asked for again.
  for (const [key, text] of Object.entries(words)) if (/^t\d+:/.test(text) || (!/hi|mr/.test(lang) && /[\u0904-\u0939]/.test(text))) delete words[key];
  Object.assign(words, FIXED[lang]);
  books.set(lang, words);
  const missing = KEYS.filter((key) => !words[key]);
  if (args.includes("--list")) { missing.forEach((key) => console.log(key)); continue; }
  if (args.includes("--check")) { console.log(lang, missing.length ? `misses ${missing.length}: ${missing.slice(0, 5).join(" / ")}` : `has all ${KEYS.length}`); if (missing.length) process.exitCode = 1; continue; }
  for (let at = 0; at < missing.length; at += 14) {
    jobs.push(async () => {
      let left = missing.slice(at, at + 14);
      for (let tries = 0; left.length && tries < 6; tries++) {
        const names = left.map((_, i) => `t${i + 1}`), schema = { type: "object", properties: Object.fromEntries(names.map((name) => [name, { type: "string" }])), required: names, additionalProperties: false };
        const reply = await write<Record<string, string>>(rules(lang), left.map((text, i) => `t${i + 1}: ${text}${HINDI[text] && lang !== "hi-IN" ? `   [Hindi: ${HINDI[text]}]` : ""}`).join("\n"), "words", schema).catch(() => null);
        // Sarvam allows only so many requests a minute.
        if (!reply) await new Promise((done) => setTimeout(done, 5000 + tries * 4000));
        left = left.filter((key, i) => { const text = reply?.[`t${i + 1}`]?.replace(/^t\d+:\s*/, "").replace(/\s*\[Hindi:.*$/, ""); if (!good(key, text, lang)) return true; words[key] = text.trim(); return false; });
      }
      if (left.length) console.log(lang, "still open:", left.join(" / "));
      save(lang);
    });
  }
}
await Promise.all(Array.from({ length: 4 }, async () => { for (let job = jobs.shift(); job; job = jobs.shift()) await job(); }));
if (!args.includes("--check") && !args.includes("--list")) for (const lang of langs) { save(lang); console.log(lang, Object.keys(books.get(lang)!).length, "of", KEYS.length); }
