/**
 * Makes the voices of the sample family, once, with Sarvam. Spends about 3 credits.
 * Run: npx tsx --env-file=.env scripts/make-sample.mts
 * A file that exists is kept. The people are invented, and every voice is a ready-made one.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { fromBase64 } from "../src/lib/bytes";
import type { Gender, Lang } from "../src/lib/languages";
import { hear, mp3Seconds, speak } from "../src/server/sarvam";

const LINES: Record<string, [Lang, "host" | Gender, string]> = {
  "host-open": ["en-IN", "host", "You're listening to Ghar FM, the Sharma family's own station."],
  "host-dadi": ["en-IN", "host", "First, from Dadi's kitchen."],
  "host-kavin": ["en-IN", "host", "Next, a brand new cook."],
  "host-rupa": ["en-IN", "host", "And now, Rupa Mashi."],
  "host-close": ["en-IN", "host", "That was our show. Dadi has a question for you, and she is free now. Give her a call!"],
  "dadi-own": ["hi-IN", "female", "आज मैंने गाजर का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था।"],
  "kavin-own": ["ta-IN", "male", "பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்!"],
  "rupa-own": ["bn-IN", "female", "আজ খুব ঠান্ডা পড়েছে। একা বসে চা খাচ্ছি।"],
  "dadi-en": ["en-IN", "female", "Today I made carrot pickle, just the way your grandfather liked it."],
  "kavin-en": ["en-IN", "male", "Dadi, I made sambar for the first time today. A little too much salt!"],
  "rupa-en": ["en-IN", "female", "It is very cold today. I am sitting alone, having my tea."],
  "dadi-fell": ["hi-IN", "female", "बेटा, चिंता मत करना। मैं बाथरूम में फिसल गई थी, अब ठीक हूँ।"],
  "coach-hi": ["hi-IN", "female", "हाँ दादी, मैंने अच्छे से खाया।"],
  "job-rupa": ["bn-IN", "female", "আমার প্রথম কাজ ছিল ট্রাম অফিসে টাইপিস্টের।"],
  "job-kavin": ["ta-IN", "male", "என் முதல் வேலை, என் மாமாவுக்காக பைக் சரி செய்வது."],
};
const secs: Record<string, number> = {};
for (const [name, [lang, who, text]] of Object.entries(LINES)) {
  const file = `assets/audio/${name}.mp3`;
  if (!existsSync(file)) writeFileSync(file, fromBase64((await speak(text, lang, who)).audio));
  secs[name] = mp3Seconds(new Uint8Array(readFileSync(file)));
}
const rows = Object.keys(LINES).map((name) => `  "${name}": { src: require("../../assets/audio/${name}.mp3") as number, secs: ${secs[name]} },`);
writeFileSync("src/lib/clips.ts", `/** Written by scripts/make-sample.mts. The sample family's voices, made with Sarvam Bulbul. */\nexport const CLIPS = {\n${rows.join("\n")}\n};\nexport type Clip = keyof typeof CLIPS;\n`);
console.log(secs);
for (const name of ["dadi-own", "kavin-own", "rupa-own"]) {
  const heard = await hear(new Uint8Array(readFileSync(`assets/audio/${name}.mp3`)), "audio/mpeg");
  console.log(name, heard.lang, heard.text === LINES[name]![2] ? "heard back word for word" : heard.text);
}
