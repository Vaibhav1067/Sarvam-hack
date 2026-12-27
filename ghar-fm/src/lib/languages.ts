/** The languages a person can listen in. People may speak in any language Sarvam understands. */
export type Lang = "en-IN" | "hi-IN" | "ta-IN" | "bn-IN" | "te-IN" | "mr-IN" | "gu-IN" | "kn-IN" | "ml-IN" | "pa-IN" | "od-IN";
export type Gender = "female" | "male";

export const LANGS: Record<Lang, { name: string; own: string }> = {
  "en-IN": { name: "English", own: "English" },
  "hi-IN": { name: "Hindi", own: "हिन्दी" },
  "ta-IN": { name: "Tamil", own: "தமிழ்" },
  "bn-IN": { name: "Bengali", own: "বাংলা" },
  "te-IN": { name: "Telugu", own: "తెలుగు" },
  "mr-IN": { name: "Marathi", own: "मराठी" },
  "gu-IN": { name: "Gujarati", own: "ગુજરાતી" },
  "kn-IN": { name: "Kannada", own: "ಕನ್ನಡ" },
  "ml-IN": { name: "Malayalam", own: "മലയാളം" },
  "pa-IN": { name: "Punjabi", own: "ਪੰਜਾਬੀ" },
  "od-IN": { name: "Odia", own: "ଓଡ଼ିଆ" },
};
export const LANG_CODES = Object.keys(LANGS) as Lang[];

const OTHERS: Record<string, string> = {
  "ur-IN": "Urdu", "as-IN": "Assamese",
};
const SCRIPTS: [RegExp, string][] = [
  [/[\u0900-\u097F]/, "hi-IN"], [/[\u0B80-\u0BFF]/, "ta-IN"], [/[\u0C00-\u0C7F]/, "te-IN"], [/[\u0C80-\u0CFF]/, "kn-IN"], [/[\u0980-\u09FF]/, "bn-IN"],
  [/[\u0A80-\u0AFF]/, "gu-IN"], [/[\u0A00-\u0A7F]/, "pa-IN"], [/[\u0D00-\u0D7F]/, "ml-IN"], [/[\u0B00-\u0B7F]/, "od-IN"], [/[a-z]/i, "en-IN"],
];
/** The language something is written in, told from its letters. Hindi and Marathi share theirs, so the reader's own language settles it. */
export function languageOf(text: string, reader?: Lang): string {
  const found = SCRIPTS.find(([letters]) => letters.test(text))?.[1] ?? "en-IN";
  return found === "hi-IN" && reader === "mr-IN" ? "mr-IN" : found;
}
export const languageName = (code: string | null) => (code ? LANGS[code as Lang]?.name ?? OTHERS[code] ?? "another language" : "another language");

/**
 * Bulbul v4 Flash voices. Ids come from docs.sarvam.ai (text to speech, voices), chosen by Vaibhav after
 * measuring each sample. They are ready-made: nobody in a family ever has their own voice copied.
 */
const VOICES: Record<Lang, { host: string } & Record<Gender, string>> = {
  "en-IN": { host: "sanchita_en_companion", female: "aparna_en_companion", male: "shubh_en_narration_gentle" },
  "hi-IN": { host: "shubh_hi_stories_mixed", female: "roopa_hi_companion", male: "ratan_hi_latenight_warm" },
  "ta-IN": { host: "gokul_ta_narration", female: "meenakshi_ta_narration", male: "vijay_ta_narration" },
  "bn-IN": { host: "arnab_bn_conversation", female: "roopa_bn_conversational", male: "bimal_bn_suspense" },
  "te-IN": { host: "kavitha_te_conversation", female: "sravani_te_companion", male: "charan_te_companion" },
  "mr-IN": { host: "rupali_mr_stories", female: "ishita_mr_conversational", male: "nilesh_mr_conversation" },
  "gu-IN": { host: "pooja_gu_customer", female: "pooja_gu_conversational", male: "bhavik_gu_conversation" },
  "kn-IN": { host: "prajwal_kn_narration", female: "chaitra_kn_conversation", male: "chetan_kn_conversation" },
  "ml-IN": { host: "nimisha_ml_companion", female: "anagha_ml_companion", male: "midhun_ml_companion" },
  // Bulbul v4 Flash has no female Punjabi voice yet, so a man reads for everyone.
  "pa-IN": { host: "harpreet_pa_narration", female: "anand_pa_conversation", male: "anand_pa_conversation" },
  // Odia is "od-IN", but its voices say "or".
  "od-IN": { host: "barsha_or_stories", female: "ipsita_or_customer", male: "niranjan_or_companion" },
};
export const voiceFor = (lang: Lang, who: "host" | Gender) => VOICES[lang][who];
