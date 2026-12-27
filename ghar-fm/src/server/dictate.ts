/** Sarvam Dictate: speech to tidy text, for somebody who would rather say it than type it. */
import { ask, fileForm } from "./sarvam";

export async function dictate(audio: Uint8Array<ArrayBuffer>, type: string): Promise<{ text: string; lang: string | null }> {
  const form = fileForm(audio, type);
  form.append("language_code", "auto");
  form.append("mode", "transcribe");
  const { text, language_code: heard } = await ask<{ text: string; language_code?: string | null }>("/v2/dictate", form);
  // Odia is "or-IN" to Dictate and "od-IN" everywhere else.
  return { text: text.trim(), lang: heard === "or-IN" ? "od-IN" : heard ?? null };
}
