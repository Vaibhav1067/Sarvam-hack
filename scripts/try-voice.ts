/**
 * One real voice note through transcribe, translate and speak, using our own library code.
 *
 *   npm run try-voice -- path/to/audio.m4a ta-IN [male|female] [--offline]
 */
import { Language, LANGUAGES, VoiceGender } from "../src/lib/contract";
import { insertFamily } from "../src/lib/db/families";
import { getAudio } from "../src/lib/db/storage";
import { speak } from "../src/lib/sarvam/speak";
import { transcribe } from "../src/lib/sarvam/transcribe";
import { translate } from "../src/lib/sarvam/translate";
import { memberVoice } from "../src/lib/sarvam/voices";
import { printCredits, readRecording, saveAudio, startInProcess, stop } from "./offline/in-process";

const USAGE = `Usage: npm run try-voice -- path/to/audio.m4a ta-IN [male|female] [--offline]
Languages: ${LANGUAGES.join(", ")}`;

async function main() {
  const [file, target, voice = "female"] = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
  const language = Language.safeParse(target);
  const gender = VoiceGender.safeParse(voice);
  if (!file || !language.success || !gender.success) stop(USAGE);

  const { db } = await startInProcess();
  const recording = readRecording(file);
  const scope = { familyId: (await insertFamily("Try")).id };

  const heard = await transcribe({
    audio: recording.bytes, contentType: recording.type.contentType, durationMs: recording.durationMs, scope,
  });
  console.log(`Detected language: ${heard.languageCode ?? "not sure"}`);
  console.log(`Transcript:        ${heard.transcript || "(no words heard)"}`);
  if (!heard.transcript) stop("Nothing to translate.");
  if (!heard.languageCode) stop("Without a detected language there is nothing to translate from.");

  const translated = await translate({
    text: heard.transcript, from: heard.languageCode, to: language.data, gender: gender.data, scope,
  });
  console.log(`In ${language.data}:          ${translated}`);

  const speaker = memberVoice(language.data, gender.data);
  const path = await speak({ text: translated, language: language.data, speaker, scope });
  console.log(`Spoken by ${speaker}, saved to ${saveAudio(`try-voice-${language.data}`, await getAudio(path))}`);

  await printCredits(db);
}

main().catch((error: unknown) => stop(error instanceof Error ? `${error.name}: ${error.message}` : "Failed."));
