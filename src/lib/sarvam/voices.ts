import type { Language, VoiceGender } from "../contract";

/**
 * Bulbul v4 Flash voices, one per language and gender, plus one host for each language.
 *
 * Every id is on https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices.
 * That page gives no gender for the regional voices, so on Dec 25, 2026 the pitch of each
 * official sample was measured (median, in Hz). It is written beside each voice: about 90 to
 * 165 is a male voice and about 180 to 285 a female one. Odia is "od-IN", but its ids say "or".
 */
type VoiceSet = { host: string; female: string | null; male: string };

const VOICES: Record<Language, VoiceSet> = {
  "hi-IN": { host: "shubh_hi_stories_mixed" /* 107 */, female: "roopa_hi_companion" /* 242 */, male: "ratan_hi_latenight_warm" /* 138 */ },
  "en-IN": { host: "sanchita_en_companion" /* 254 */, female: "aparna_en_companion" /* 219 */, male: "shubh_en_narration_gentle" /* 96 */ },
  "ta-IN": { host: "gokul_ta_narration" /* 137 */, female: "meenakshi_ta_narration" /* 271 */, male: "vijay_ta_narration" /* 136 */ },
  "te-IN": { host: "kavitha_te_conversation" /* 254 */, female: "sravani_te_companion" /* 271 */, male: "charan_te_companion" /* 144 */ },
  "kn-IN": { host: "prajwal_kn_narration" /* 138 */, female: "chaitra_kn_conversation" /* 222 */, male: "chetan_kn_conversation" /* 132 */ },
  "mr-IN": { host: "rupali_mr_stories" /* 229 */, female: "ishita_mr_conversational" /* 239 */, male: "nilesh_mr_conversation" /* 130 */ },
  // Only three Bengali voices exist. "arnab" measured 225, so it is not used as a male voice.
  "bn-IN": { host: "arnab_bn_conversation" /* 225 */, female: "roopa_bn_conversational" /* 219 */, male: "bimal_bn_suspense" /* 104 */ },
  // Only two Gujarati speakers exist, so the host shares a speaker with the female voice.
  "gu-IN": { host: "pooja_gu_customer", female: "pooja_gu_conversational" /* 281 */, male: "bhavik_gu_conversation" /* 136 */ },
  "ml-IN": { host: "nimisha_ml_companion" /* 184 */, female: "anagha_ml_companion" /* 242 */, male: "midhun_ml_companion" /* 119 */ },
  "od-IN": { host: "barsha_or_stories" /* 262 */, female: "ipsita_or_customer" /* 239 */, male: "niranjan_or_companion" /* 158 */ },
  // TODO: Bulbul v4 Flash has no female Punjabi voice. All three speakers measured 104 to 132.
  "pa-IN": { host: "harpreet_pa_narration" /* 125 */, female: null, male: "anand_pa_conversation" /* 104 */ },
};

export const hostVoice = (language: Language): string => VOICES[language].host;

/** The voice that reads a member's words. Falls back to the male voice where no female one exists. */
export function memberVoice(language: Language, gender: VoiceGender): string {
  return VOICES[language][gender] ?? VOICES[language].male;
}

export function missingVoices(): { language: Language; gender: VoiceGender }[] {
  return (Object.entries(VOICES) as [Language, VoiceSet][])
    .filter(([, set]) => set.female === null)
    .map(([language]) => ({ language, gender: "female" }));
}
