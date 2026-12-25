/** An invented family for building the screens without a server. Nobody here is real. */
import type { Episode, EpisodeResponse, FamilyResponse, Language, Member, NotesResponse, Segment } from "./contract";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

const asha: Member = {
  id: id(1), name: "Asha", relation: "Dadi", language: "hi-IN", voiceGender: "female", hasPhone: true, canBeCalled: true,
};
const kavin: Member = {
  id: id(2), name: "Kavin", relation: "Grandson", language: "ta-IN", voiceGender: "male", hasPhone: true, canBeCalled: false,
};
const meera: Member = {
  id: id(3), name: "Meera", relation: "Bua", language: "en-IN", voiceGender: "female", hasPhone: false, canBeCalled: false,
};

export const mockFamily: FamilyResponse = {
  me: kavin,
  family: { id: id(100), name: "The Sharma family", inviteCode: "MANGO-7Q4K", members: [asha, kavin, meera] },
};

const words = {
  asha: {
    "hi-IN": "आज मैंने आम का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था।",
    "en-IN": "Today I made mango pickle, just the way your grandfather liked it.",
    "ta-IN": "இன்று நான் மாங்காய் ஊறுகாய் போட்டேன். உங்கள் தாத்தாவுக்குப் பிடித்த மாதிரியே.",
  },
  kavin: {
    "ta-IN": "பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்!",
    "en-IN": "Dadi, I made sambar for the first time today. A little too much salt!",
    "hi-IN": "दादी, आज मैंने पहली बार सांभर बनाया। नमक थोड़ा ज़्यादा हो गया!",
  },
  meera: {
    "en-IN": "The mango tree outside my window has flowered. It made me think of home.",
    "hi-IN": "मेरी खिड़की के बाहर आम के पेड़ पर बौर आ गया है। मुझे घर याद आ गया।",
    "ta-IN": "என் ஜன்னலுக்கு வெளியே மாமரம் பூத்திருக்கிறது. வீட்டு ஞாபகம் வந்தது.",
  },
} as const;

const host = {
  "hi-IN": ["घर एफएम में आपका स्वागत है। आज हमारे पास तीन आवाज़ें हैं।", "सबसे पहले, दादी की रसोई से।", "अब सुनिए, एक नए रसोइये को।", "और अब मीरा बुआ।", "दादी को फ़ोन कीजिए और अचार की विधि पूछिए।"],
  "en-IN": ["Welcome to Ghar FM. We have three voices from home today.", "First, from Dadi's kitchen.", "Next, a brand new cook.", "And now, Meera Bua.", "Call Dadi, and ask her for the pickle recipe."],
  "ta-IN": ["கர் எஃப்எம்-க்கு வரவேற்கிறோம். இன்று மூன்று குரல்கள்.", "முதலில், பாட்டியின் சமையலறையிலிருந்து.", "அடுத்து, ஒரு புதிய சமையல்காரர்.", "இப்போது மீரா அத்தை.", "பாட்டியை அழைத்து ஊறுகாய் செய்முறையைக் கேளுங்கள்."],
} as const;

const reason = {
  "hi-IN": "उनसे पूछिए कि वे आम का अचार कैसे बनाती हैं।",
  "en-IN": "Ask her how she makes the mango pickle.",
  "ta-IN": "மாங்காய் ஊறுகாய் எப்படிச் செய்கிறார் என்று அவரிடம் கேளுங்கள்.",
} as const;

type MockLanguage = keyof typeof host;

export const mockNotes: NotesResponse = {
  notes: ([["asha", asha], ["kavin", kavin], ["meera", meera]] as const).map(([key, member], index) => ({
    id: id(200 + index),
    memberId: member.id,
    source: "recording",
    durationMs: 9_000 + index * 1_500,
    status: "ready",
    error: null,
    transcript: (words[key] as Record<string, string>)[member.language]!,
    transcriptEn: words[key]["en-IN"],
    languageCode: member.language,
    isNew: true,
    needsCall: false,
    createdAt: `2026-12-2${2 + index}T10:00:00.000Z`,
  })),
};

/** The same episode as it would be returned for each listener's language. */
export function mockEpisode(language: Language): EpisodeResponse {
  const lang: MockLanguage = language in host ? (language as MockLanguage) : "en-IN";
  const segments: Segment[] = [];
  const add = (part: Pick<Segment, "kind" | "text"> & Partial<Segment>) => {
    const position = segments.length;
    segments.push({
      id: id(300 + position), position, memberId: null, speakerName: "Ghar FM", audioLanguage: lang,
      audioUrl: null, startMs: 0, endMs: null, ...part,
    });
  };

  add({ kind: "host", text: host[lang][0] });
  ([["asha", asha], ["kavin", kavin], ["meera", meera]] as const).forEach(([key, member], index) => {
    add({ kind: "host", text: host[lang][index + 1]! });
    const speaker = { memberId: member.id, speakerName: member.name };
    const sameLanguage = member.language === lang;
    add({
      ...speaker, kind: "original_voice", audioLanguage: member.language,
      text: (words[key] as Record<string, string>)[member.language]!, endMs: sameLanguage ? null : 4_000,
    });
    if (!sameLanguage) add({ ...speaker, kind: "translated_voice", text: words[key][lang] });
  });
  add({ kind: "outro", text: host[lang][4] });

  const episode: Episode = {
    id: id(400),
    title: "Pickle, sambar and a mango tree",
    status: "ready",
    language: lang,
    languages: ["hi-IN", "ta-IN", "en-IN"],
    segments,
    call: { memberId: asha.id, name: asha.name, relation: asha.relation, reason: reason[lang], phone: null },
    createdAt: "2026-12-25T06:00:00.000Z",
  };
  return { episode };
}
