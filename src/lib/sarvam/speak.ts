import "server-only";
import type { SarvamAI } from "sarvamai";
import type { Language } from "../contract";
import { putAudio } from "../db/storage";
import { cacheKey, readCache, writeCache } from "./cache";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { SarvamError } from "./errors";
import { cost } from "./prices";
import { scopeColumns, scopeKey, type Scope } from "./scope";
import { splitText } from "./text";

const MODEL = "bulbul:v4-flash";
const MAX_CHARACTERS = 2_500;

type Input = { text: string; language: Language; speaker: string; scope: Scope };

/** Speaks the text and returns the path of the MP3 in private storage. */
export async function speak({ text, language, speaker, scope }: Input): Promise<string> {
  const settings = { language, speaker, codec: "mp3", preprocessing: true };
  const key = cacheKey({ product: "speak", scope: scopeKey(scope), model: MODEL, settings, input: text });
  const cached = await readCache(key);
  if (cached?.audio_path) return cached.audio_path;

  const chunks: Buffer[] = [];
  for (const part of splitText(text, MAX_CHARACTERS)) {
    await checkCredits();
    const response = await callSarvam((client, options) =>
      client.textToSpeech.convert({
        text: part,
        language_code: language,
        model: MODEL,
        speaker: speaker as SarvamAI.TextToSpeechSpeaker,
        output_audio_codec: "mp3",
        // Reads numbers and dates as words.
        enable_preprocessing: true,
      }, options));
    await logUsage("speak", scope.familyId, cost.speak(part.length));
    // MP3 is a stream of frames, so parts can simply follow each other.
    for (const audio of response.audios) chunks.push(Buffer.from(audio, "base64"));
  }
  const bytes = Buffer.concat(chunks);
  if (bytes.byteLength === 0) throw new SarvamError("unavailable");

  const path = `speech/${scope.familyId}/${key}.mp3`;
  await putAudio(path, bytes, "audio/mpeg");
  await writeCache({ key, kind: "speak", audio_path: path, ...scopeColumns(scope) });
  return path;
}
