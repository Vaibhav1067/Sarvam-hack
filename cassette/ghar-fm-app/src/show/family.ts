/**
 * An invented family. Nobody here is real, and nothing is sent anywhere.
 * The fields match what the Ghar FM server already returns, so a design never
 * shows something the backend could not give it.
 */
export type Lang = "en" | "hi" | "ta" | "bn" | "te";
export type MemberId = "asha" | "kavin" | "rupa" | "ravi" | "meera";

export type Member = {
  id: MemberId;
  /** How the family calls them. */
  relation: string;
  name: string;
  lang: Lang;
  /** Null when they have not recorded anything this week. */
  spoke: string | null;
};

export const LANGUAGE: Record<Lang, { english: string; own: string; letter: string }> = {
  en: { english: "English", own: "English", letter: "A" },
  hi: { english: "Hindi", own: "हिन्दी", letter: "अ" },
  ta: { english: "Tamil", own: "தமிழ்", letter: "அ" },
  bn: { english: "Bengali", own: "বাংলা", letter: "অ" },
  te: { english: "Telugu", own: "తెలుగు", letter: "అ" },
};

export const MEMBERS: Record<MemberId, Member> = {
  asha: { id: "asha", relation: "Dadi", name: "Asha", lang: "hi", spoke: "today" },
  kavin: { id: "kavin", relation: "Kavin", name: "Kavin", lang: "ta", spoke: "yesterday" },
  rupa: { id: "rupa", relation: "Rupa Mashi", name: "Rupa", lang: "bn", spoke: "today" },
  ravi: { id: "ravi", relation: "Ravi Chacha", name: "Ravi", lang: "te", spoke: null },
  meera: { id: "meera", relation: "Meera", name: "Meera", lang: "en", spoke: null },
};

export const FAMILY = "The Sharma family";
export const ME = MEMBERS.meera;
export const SPOKE: MemberId[] = ["asha", "kavin", "rupa"];

/** What each person said, in their own language and in the two the mockups listen in. */
export const NOTES: Record<"asha" | "kavin" | "rupa", { own: string; en: string; hi: string }> = {
  asha: {
    own: "आज मैंने गाजर का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था।",
    en: "Today I made carrot pickle, just the way your grandfather liked it.",
    hi: "आज मैंने गाजर का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था।",
  },
  kavin: {
    own: "பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்!",
    en: "Dadi, I made sambar for the first time today. A little too much salt!",
    hi: "दादी, आज मैंने पहली बार सांभर बनाया। नमक थोड़ा ज़्यादा हो गया!",
  },
  rupa: {
    own: "আজ খুব ঠান্ডা পড়েছে। একা বসে চা খাচ্ছি।",
    en: "It is very cold today. I am sitting alone, having my tea.",
    hi: "आज बहुत ठंड है। मैं अकेली बैठकर चाय पी रही हूँ।",
  },
};

export const SHOW = {
  title: "Carrot pickle, salty sambar and tea for one",
  past: [
    { title: "The scooter that would not start", day: "19 December" },
    { title: "Exam results and a new puppy", day: "12 December" },
    { title: "Three recipes for one lauki", day: "5 December" },
  ],
};

export const PROMPT = { en: "What did you cook today?", hi: "आज आपने क्या पकाया?" };

export const CALL = {
  who: MEMBERS.rupa,
  reason: "She is having her tea alone today. Keep her company for ten minutes.",
  callsThisWeek: 3,
};

/**
 * host   the presenter, in the listener's language
 * real   the person's own recording
 * yours  the same words in the listener's language
 * outro  the presenter's goodbye, with the reason to call
 */
export type Segment = {
  kind: "host" | "real" | "yours" | "outro";
  who: keyof typeof NOTES | null;
  lang: Lang;
  text: string;
  secs: number;
};

const HOST = {
  en: {
    open: "Welcome to Ghar FM. We have three voices from home today.",
    asha: "First, from Dadi's kitchen.",
    kavin: "Next, a brand new cook.",
    rupa: "And now, Rupa Mashi.",
    close: "Rupa Mashi is having her tea alone today. Give her a call.",
  },
  hi: {
    open: "घर एफएम में आपका स्वागत है। आज घर से तीन आवाज़ें हैं।",
    asha: "सबसे पहले, दादी की रसोई से।",
    kavin: "अब सुनिए, एक नए रसोइये को।",
    rupa: "और अब, रूपा मौसी।",
    close: "रूपा मौसी आज अकेली चाय पी रही हैं। उन्हें फ़ोन कीजिए।",
  },
};

export function segmentsFor(listener: "en" | "hi"): Segment[] {
  const host = HOST[listener];
  const list: Segment[] = [{ kind: "host", who: null, lang: listener, text: host.open, secs: 6 }];
  for (const who of ["asha", "kavin", "rupa"] as const) {
    const member = MEMBERS[who];
    list.push({ kind: "host", who, lang: listener, text: host[who], secs: 3 });
    list.push({ kind: "real", who, lang: member.lang, text: NOTES[who].own, secs: 9 });
    // Someone who shares the listener's language is not translated.
    if (member.lang !== listener) {
      list.push({ kind: "yours", who, lang: listener, text: NOTES[who][listener], secs: 7 });
    }
  }
  list.push({ kind: "outro", who: "rupa", lang: listener, text: host.close, secs: 7 });
  return list;
}

export const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(Math.floor(secs % 60)).padStart(2, "0")}`;
