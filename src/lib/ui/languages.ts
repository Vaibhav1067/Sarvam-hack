import { LANGUAGES, type Language } from "../contract";

type LanguageInfo = {
  /** The language's name in its own script. */
  own: string;
  english: string;
  greeting: string;
};

export const LANGUAGE_INFO: Record<Language, LanguageInfo> = {
  "hi-IN": { own: "हिन्दी", english: "Hindi", greeting: "नमस्ते" },
  "en-IN": { own: "English", english: "English", greeting: "Hello" },
  "ta-IN": { own: "தமிழ்", english: "Tamil", greeting: "வணக்கம்" },
  "te-IN": { own: "తెలుగు", english: "Telugu", greeting: "నమస్కారం" },
  "kn-IN": { own: "ಕನ್ನಡ", english: "Kannada", greeting: "ನಮಸ್ಕಾರ" },
  "mr-IN": { own: "मराठी", english: "Marathi", greeting: "नमस्कार" },
  "bn-IN": { own: "বাংলা", english: "Bengali", greeting: "নমস্কার" },
  "gu-IN": { own: "ગુજરાતી", english: "Gujarati", greeting: "નમસ્તે" },
  "pa-IN": { own: "ਪੰਜਾਬੀ", english: "Punjabi", greeting: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ" },
};

export function isLanguage(value: unknown): value is Language {
  return (LANGUAGES as readonly unknown[]).includes(value);
}

/**
 * The English name of any language code. Saaras can hear languages outside our list,
 * so this cannot rely on LANGUAGE_INFO alone.
 */
export function englishName(code: string): string {
  if (isLanguage(code)) return LANGUAGE_INFO[code].english;
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code.split("-")[0]!) ?? code;
  } catch {
    return code;
  }
}
