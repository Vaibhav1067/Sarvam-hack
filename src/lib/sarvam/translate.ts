import "server-only";
import type { SarvamAI } from "sarvamai";
import type { VoiceGender } from "../contract";
import { cacheKey, readCache, writeCache } from "./cache";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { cost } from "./prices";
import { scopeColumns, scopeKey, type Scope } from "./scope";
import { splitText } from "./text";

/** Mayura speaks these in an everyday tone. Saaras can also hear others, such as Urdu. */
const MAYURA = new Set([
  "bn-IN", "en-IN", "gu-IN", "hi-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN",
]);

type Input = {
  text: string;
  from: string;
  to: string;
  /** Helps languages where verbs change with the speaker. */
  gender?: VoiceGender;
  scope: Scope;
};

export async function translate({ text, from, to, gender, scope }: Input): Promise<string> {
  if (from === to || !text.trim()) return text;

  const isMayura = MAYURA.has(from) && MAYURA.has(to);
  const model = isMayura ? "mayura:v1" : "sarvam-translate:v1";
  const mode = isMayura ? "modern-colloquial" : "formal";
  const key = cacheKey({
    product: "translate", scope: scopeKey(scope), model, settings: { from, to, mode, gender: gender ?? "" }, input: text,
  });
  const cached = scope.isTemporary ? null : await readCache(key);
  if (cached) return (cached.result as { text: string }).text;

  const parts: string[] = [];
  for (const input of splitText(text, isMayura ? 1_000 : 2_000)) {
    await checkCredits();
    const response = await callSarvam((client, options) =>
      client.text.translate({
        input, model, mode,
        source_language_code: from as SarvamAI.TranslateSourceLanguage,
        target_language_code: to as SarvamAI.TranslateTargetLanguage,
        ...(gender && { speaker_gender: gender === "female" ? "Female" : "Male" }),
      }, options));
    await logUsage("translate", scope.familyId, cost.translate(input.length));
    parts.push(response.translated_text.trim());
  }

  const translated = parts.join(" ");
  if (!scope.isTemporary) {
    await writeCache({ key, kind: "translate", result: { text: translated }, ...scopeColumns(scope) });
  }
  return translated;
}
