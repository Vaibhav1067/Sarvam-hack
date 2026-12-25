/** A recording sent from the app, checked before anything is paid for. */
import "server-only";
import { detectAudio, wavDurationMs, type AudioType } from "../audio/detect";
import { CreateNoteFields, MAX_NOTE_MS } from "../contract";
import { ApiProblem } from "./http";

/** Vercel refuses bodies over 4.5 MB. A 28 second voice note is well under 1 MB. */
const MAX_BYTES = 4_000_000;

export type SentRecording = { audio: Uint8Array; type: AudioType; durationMs: number };

/** The "audio" and "durationMs" parts of the form. The type is read from the file itself. */
export async function readRecording(request: Request): Promise<SentRecording> {
  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  if (!form || !(file instanceof Blob)) throw new ApiProblem("invalid_request", "The recording is missing. Please record again.");
  if (file.size > MAX_BYTES) throw new ApiProblem("invalid_request", "That recording is too large. Please keep it under 28 seconds.");
  const { durationMs } = CreateNoteFields.parse({ durationMs: form.get("durationMs") });

  const audio = new Uint8Array(await file.arrayBuffer());
  const type = detectAudio(audio);
  if (!type) throw new ApiProblem("invalid_request", "That file is not a recording we can use. Please record again.");
  if (type.extension === "wav" && wavDurationMs(audio) > MAX_NOTE_MS + 500) {
    throw new ApiProblem("invalid_request", "Please keep it under 28 seconds.");
  }
  return { audio, type, durationMs };
}
