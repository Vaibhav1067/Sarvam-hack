import "server-only";
import { cacheKey, readCache, writeCache } from "./cache";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { cost } from "./prices";
import { scopeColumns, scopeKey, type Scope } from "./scope";

const MODEL = "saaras:v4";
const MODE = "transcribe";

export type Transcript = { transcript: string; languageCode: string | null };

type Input = { audio: Uint8Array; contentType: string; durationMs: number; scope: Scope };

/** What was said, in the speaker's language. Saaras detects the language. */
export async function transcribe({ audio, contentType, durationMs, scope }: Input): Promise<Transcript> {
  const key = cacheKey({
    product: "transcribe", scope: scopeKey(scope), model: MODEL, settings: { mode: MODE }, input: audio,
  });
  const cached = await readCache(key);
  if (cached) return cached.result as Transcript;

  await checkCredits();
  const extension = contentType.split("/")[1]?.split(";")[0] ?? "webm";
  const response = await callSarvam((client, options) =>
    client.speechToText.transcribe({
      file: { data: audio, filename: `note.${extension}`, contentType: contentType.split(";")[0] },
      model: MODEL,
      mode: MODE,
    }, options));
  await logUsage("transcribe", scope.familyId, cost.transcribe(Math.ceil(durationMs / 1_000)));

  const result: Transcript = {
    transcript: response.transcript.trim(), languageCode: response.language_code ?? null,
  };
  await writeCache({ key, kind: "transcribe", result, ...scopeColumns(scope) });
  return result;
}
