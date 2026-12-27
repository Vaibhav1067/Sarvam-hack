/** Who is who, and what a show is made of. The Sharma family is invented: nobody here is real. */
import { CLIPS, type Clip } from "./clips";
import type { Gender, Lang } from "./languages";
import { VOICES } from "./voices";

export type FaceId = "dadi" | "kavin" | "rupa" | "ravi" | "meera";
export type Person = { name: string; face: FaceId; lang: Lang; gender: Gender };
export const SAMPLE: Record<FaceId, Person> = {
  dadi: { name: "Dadi", face: "dadi", lang: "hi-IN", gender: "female" },
  kavin: { name: "Kavin", face: "kavin", lang: "ta-IN", gender: "male" },
  rupa: { name: "Rupa Mashi", face: "rupa", lang: "bn-IN", gender: "female" },
  ravi: { name: "Ravi Chacha", face: "ravi", lang: "te-IN", gender: "male" },
  meera: { name: "Meera", face: "meera", lang: "en-IN", gender: "female" },
};
/** The colour of a voice on the wave. */
export const TINT: Record<FaceId, string> = { dadi: "#F0437F", kavin: "#E8791A", rupa: "#209686", ravi: "#5B62C9", meera: "#8457B8" };

/** A sound: one that ships with the app (a number on phones, something else on the web), or one held in memory as base64. */
export type Voice = { text: string; secs: number; src: { asset: number } | string; type?: string };
/** What Sarvam Prism heard in a note: does the speaker need help now, and how do they feel? */
export type Feeling = { worried: boolean; mood: "happy" | "ordinary" | "serious" };
/** What one person said. `en` is the English that the host and every translation start from. */
export type Item = Person & { id: string; own: Voice; spoken: string | null; en: string; me?: boolean; sample?: boolean; feeling?: Feeling; /** Who wrote the old letter that this is. */ letter?: string };
/** A show in one listener's language: the host's lines (intro, one per item, outro) and everyone's words. */
export type Voiced = { host: Voice[]; items: Voice[] };
export type Show = {
  id: string;
  no: number;
  date: string;
  title: string;
  script: string[];
  items: Item[];
  voiced: Partial<Record<Lang, Voiced>>;
  call: { name: string; reason: string; question: string };
  sample?: boolean;
};

const clip = (name: Clip, text: string): Voice => ({ text, secs: CLIPS[name].secs, src: { asset: CLIPS[name].src }, type: "audio/mpeg" });
export const COACH = clip("coach-hi", "हाँ दादी, मैंने अच्छे से खाया।");
export const WEEKLY = "What was your first job?";
export const JOBS = {
  rupa: { ...clip("job-rupa", "আমার প্রথম কাজ ছিল ট্রাম অফিসে টাইপিস্টের।"), en: "Typist at the tram office" },
  kavin: { ...clip("job-kavin", "என் முதல் வேலை, என் மாமாவுக்காக பைக் சரி செய்வது."), en: "Fixing bikes for my uncle" },
};

const said = (face: "dadi" | "kavin" | "rupa", own: string, en: string): Item => ({
  ...SAMPLE[face], id: `sample-${face}`, own: clip(`${face}-own`, own), spoken: SAMPLE[face].lang, en, sample: true,
});
export const SAMPLE_ITEMS: Item[] = [
  said("dadi", "आज मैंने गाजर का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था।", "Today I made carrot pickle, just the way your grandfather liked it."),
  said("kavin", "பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்!", "Dadi, I made sambar for the first time today. A little too much salt!"),
  said("rupa", "আজ খুব ঠান্ডা পড়েছে। একা বসে চা খাচ্ছি।", "It is very cold today. I am sitting alone, having my tea."),
];
const SCRIPT = [
  "You're listening to Ghar FM, the Sharma family's own station.", "First, from Dadi's kitchen.", "Next, a brand new cook.", "And now, Rupa Mashi.",
  "That was our show. Dadi has a question for you, and she is free now. Give her a call!",
];
/** The same show in the other languages. Nobody is replaced in a language that they speak themselves. */
const spoken = Object.fromEntries(Object.entries(VOICES).map(([lang, { host, items }]) => {
  const voice = ({ src, secs, text }: { src: number; secs: number; text: string }): Voice => ({ text, secs, src: { asset: src }, type: "audio/mpeg" });
  return [lang, { host: host.map(voice), items: items.map((line, i) => (line ? voice(line) : SAMPLE_ITEMS[i]!.own)) }];
})) as Partial<Record<Lang, Voiced>>;
export const SAMPLE_SHOW: Show = {
  id: "sample-12", no: 12, date: "26 Dec", title: "Carrot pickle, salty sambar and tea for one", script: SCRIPT, items: SAMPLE_ITEMS, sample: true,
  voiced: {
    ...spoken,
    "en-IN": {
      host: (["host-open", "host-dadi", "host-kavin", "host-rupa", "host-close"] as const).map((name, i) => clip(name, SCRIPT[i]!)),
      items: SAMPLE_ITEMS.map((item) => clip(`${item.face as "dadi" | "kavin" | "rupa"}-en`, item.en)),
    },
  },
  call: { name: "Dadi", reason: "Free now, having tea", question: "Did you eat properly this week?" },
};
/** Older tapes for the shelf. They are only pictures of tapes. */
export const OLD_TAPES = [
  { no: 11, date: "19 Dec", title: "The scooter that would not start" },
  { no: 10, date: "12 Dec", title: "Exam results and a new puppy" },
  { no: 9, date: "5 Dec", title: "Three recipes for one lauki" },
];

export type Side = "A" | "B";
export type Piece = Voice & { key: string; who: Item | null; at: number; sub?: string; spoken?: string | null };

/** Side A plays each person's real recording. Side B plays the same words in the listener's language. */
export function piecesOf(show: Show, voiced: Voiced, lang: Lang, side: Side): Piece[] {
  const list: Omit<Piece, "at">[] = [{ ...voiced.host[0]!, key: "open", who: null }];
  show.items.forEach((item, i) => {
    list.push({ ...voiced.host[i + 1]!, key: `host-${i}`, who: null });
    const mine = voiced.items[i]!;
    list.push(side === "A" || item.spoken === lang
      ? { ...item.own, key: `own-${item.id}`, who: item, sub: item.spoken === lang ? undefined : mine.text, spoken: item.spoken }
      : { ...mine, key: `${lang}-${item.id}`, who: item, sub: item.own.text, spoken: lang });
  });
  list.push({ ...voiced.host[voiced.host.length - 1]!, key: "close", who: null });
  let at = 0;
  return list.map((piece) => ({ ...piece, at: (at += piece.secs) - piece.secs }));
}
/** Both sides in one go, for someone who only gets the sound: each real voice, then the same words in the listener's language. */
export function wholeOf(show: Show, voiced: Voiced, lang: Lang): Piece[] {
  let at = 0;
  return piecesOf(show, voiced, lang, "A").flatMap((piece) => {
    const { who } = piece, same = who && who.spoken !== lang ? voiced.items[show.items.indexOf(who)] : undefined;
    return same ? [piece, { ...same, key: `${lang}-${who!.id}`, who, sub: who!.own.text, spoken: lang, at: 0 }] : [piece];
  }).map((piece) => ({ ...piece, at: (at += piece.secs) - piece.secs }));
}
export const lengthOf = (pieces: Piece[]) => pieces.reduce((sum, piece) => sum + piece.secs, 0);
export const pieceAt = (pieces: Piece[], pos: number) => {
  let i = pieces.length - 1;
  while (i > 0 && pieces[i]!.at > pos + 0.001) i--;
  return i;
};
export const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;

/** The two handwritten lines on a tape. */
export function onTwoLines(title: string): [string, string] {
  if (title.length <= 24) return [title, ""];
  const words = title.split(" ");
  let best = 1;
  for (let i = 1; i < words.length; i++) {
    const long = (n: number) => Math.max(words.slice(0, n).join(" ").length, words.slice(n).join(" ").length);
    if (long(i) < long(best)) best = i;
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}
