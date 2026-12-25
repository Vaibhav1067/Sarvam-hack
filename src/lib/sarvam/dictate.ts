import "server-only";
import type { DictateResponse } from "../contract";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { cost } from "./prices";

type Input = { audio: Uint8Array; contentType: string; extension: string; durationMs: number; familyId: string };

/**
 * Tidy text for something said, in the speaker's own language and script. A spoken question
 * is not a note: nothing is cached or stored.
 */
export async function dictate({ audio, contentType, extension, durationMs, familyId }: Input): Promise<DictateResponse> {
  await checkCredits();
  const response = await callSarvam((client, options) =>
    client.dictate.transcribe({
      file: { data: audio, filename: `question.${extension}`, contentType },
      language_code: "auto",
      mode: "transcribe",
    }, options));
  const seconds = response.usage?.audio_duration_s ?? durationMs / 1_000;
  await logUsage("dictate", familyId, cost.dictate(Math.ceil(seconds)));

  // Odia is "or-IN" to Dictate and "od-IN" everywhere else.
  const heard = response.language_code ?? null;
  return { text: response.text.trim(), languageCode: heard === "or-IN" ? "od-IN" : heard };
}
