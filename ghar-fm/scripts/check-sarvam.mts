/**
 * Asks a running server for every Sarvam product the app uses, as a guest of the demo. About 8 credits.
 * Run: npx tsx scripts/check-sarvam.mts http://localhost:8092 [photo of a letter]
 */
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:8092", photo = process.argv[3];
let failed = 0;
const check = (name: string, good: unknown, more = "") => { console.log(good ? "ok  " : "FAIL", name, more); if (!good) failed++; };
type Reply = { status: number } & Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const ask = async (path: string, body: object): Promise<Reply> => {
  const reply = await fetch(`${base}/api/${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ guest: true, ...body }) });
  return { ...((await reply.json().catch(() => ({}))) as object), status: reply.status };
};
const clip = (name: string) => readFileSync(new URL(`../assets/audio/${name}.mp3`, import.meta.url)).toString("base64");

const speaking = ask("speak", { text: "I slipped in the bathroom this morning and my leg hurts a lot. Please do not worry.", from: "en-IN", lang: "hi-IN", who: "female", spell: true });
await Promise.all([
  (async () => {
    const said = await speaking;
    check("Mayura, Transliterate and Bulbul answer a guest", said.status === 200 && /[\u0900-\u097F]/.test(said.text) && /[a-z]/i.test(said.sounds) && said.secs > 1, said.text);
    const fall = await ask("hear", { audio: said.audio, type: "audio/mpeg", to: ["en-IN"], gender: "female" });
    check("Saaras writes it down and Prism hears the worry", fall.feeling?.worried === true, `${fall.said?.["en-IN"]} ${JSON.stringify(fall.feeling)}`);
  })(),
  (async () => {
    // Every listening language has a voice of its own, and answers in its own letters.
    const letters: Record<string, RegExp> = { "gu-IN": /[\u0A80-\u0AFF]/, "kn-IN": /[\u0C80-\u0CFF]/, "ml-IN": /[\u0D00-\u0D7F]/, "pa-IN": /[\u0A00-\u0A7F]/, "od-IN": /[\u0B00-\u0B7F]/ };
    for (const [lang, script] of Object.entries(letters)) {
      const said = await ask("speak", { text: "Call home today.", from: "en-IN", lang, who: "female" }), host = await ask("speak", { text: said.text, from: lang, lang, who: "host" });
      check(`${lang} is translated and spoken, also by the host`, said.status === 200 && script.test(said.text) && said.secs > 0.4 && host.secs > 0.4, `${said.text ?? said.message} ${said.secs}s ${host.secs}s`);
    }
  })(),
  (async () => {
    const own = await ask("words", { texts: ["Carrot pickle and a new job", "How is your knee now?"], lang: "ta-IN" });
    check("The title and the question of a show change language", own.texts?.length === 2 && own.texts.every((text: string) => /[\u0B80-\u0BFF]/.test(text)), own.texts?.join(" / ") ?? own.message);
  })(),
  (async () => {
    const pickle = await ask("hear", { audio: clip("dadi-own"), type: "audio/mpeg", to: ["en-IN"], gender: "female" });
    check("Prism is calm about pickle", pickle.feeling && !pickle.feeling.worried, JSON.stringify(pickle.feeling));
  })(),
  (async () => {
    const said = await ask("dictate", { audio: clip("kavin-own"), type: "audio/mpeg" });
    check("Dictate gives tidy Tamil", said.status === 200 && said.lang === "ta-IN", said.text ?? said.message);
  })(),
  (async () => {
    const texts = ["Today I made carrot pickle, just the way your grandfather liked it.", "It is very cold today. I am sitting alone, having my tea.", "My first job was fixing bikes for my uncle."];
    const { scores, message } = await ask("find", { question: "किसने साइकिल ठीक की थी?", texts });
    check("Token Factory finds the bikes from a Hindi question", scores?.indexOf(Math.max(...scores)) === 2, scores?.map((s: number) => s.toFixed(2)).join(" ") ?? message);
  })(),
  (async () => {
    const show = await ask("host", { notes: [{ name: "Dadi", text: "I slipped in the bathroom and my leg hurts a lot.", worried: true, mood: "serious" }, { name: "Kavin", text: "I made sambar for the first time!" }, { name: "Meera", text: "I passed my exam.", me: true }] });
    check("The host sends you to whoever needs a call", show.call === "Dadi", `${show.title} / ${show.reason} / ${show.outro}`);
  })(),
  (async () => {
    if (!photo) return;
    const letter = await ask("letter", { photo: readFileSync(photo).toString("base64"), reader: "en-IN", voice: "male" });
    check("Document AI reads the letter and Bulbul reads it aloud", letter.status === 200 && letter.secs > 1, letter.text ? `${letter.lang}: ${letter.text} = ${letter.en}` : letter.message);
  })(),
  (async () => check("a guest cannot spend on dubbing", (await ask("wish", { video: "AAAA", to: "hi-IN" })).status === 401))(),
]);
console.log(failed ? `${failed} failed` : "all passed");
process.exit(failed ? 1 : 0);
