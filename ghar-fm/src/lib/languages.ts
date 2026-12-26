/** The languages a person can listen in. People may speak in any language Sarvam understands. */
export type Lang = "en-IN" | "hi-IN" | "ta-IN" | "bn-IN" | "te-IN" | "mr-IN";
export type Gender = "female" | "male";

export const LANGS: Record<Lang, { name: string; own: string }> = {
  "en-IN": { name: "English", own: "English" },
  "hi-IN": { name: "Hindi", own: "हिन्दी" },
  "ta-IN": { name: "Tamil", own: "தமிழ்" },
  "bn-IN": { name: "Bengali", own: "বাংলা" },
  "te-IN": { name: "Telugu", own: "తెలుగు" },
  "mr-IN": { name: "Marathi", own: "मराठी" },
};
export const LANG_CODES = Object.keys(LANGS) as Lang[];

const OTHERS: Record<string, string> = {
  "gu-IN": "Gujarati", "kn-IN": "Kannada", "ml-IN": "Malayalam", "od-IN": "Odia", "pa-IN": "Punjabi", "ur-IN": "Urdu", "as-IN": "Assamese",
};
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
};
export const voiceFor = (lang: Lang, who: "host" | Gender) => VOICES[lang][who];
