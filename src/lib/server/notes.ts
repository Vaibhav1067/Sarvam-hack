import "server-only";
import type { MemberRow } from "../db/families";
import { updateNote, type NoteRow } from "../db/notes";
import { transcribe } from "../sarvam/transcribe";
import { translate } from "../sarvam/translate";
import { toProblem } from "./http";

const NOTHING_HEARD = "We could not hear any words in this recording. Please try a new one.";

/**
 * Turns a stored recording into words, and into English for the script writer. The
 * recording is always kept. On a problem the note is marked "failed" with a message for the
 * person, and can be tried again without paying twice for a step that worked.
 */
export async function processNote(
  note: NoteRow, speaker: MemberRow, audio: Uint8Array, contentType: string,
): Promise<NoteRow> {
  const scope = { familyId: note.family_id, noteId: note.id };
  try {
    const heard = await transcribe({ audio, contentType, durationMs: note.duration_ms, scope });
    if (!heard.transcript) return await updateNote(note.id, { status: "failed", error: NOTHING_HEARD });

    const languageCode = heard.languageCode ?? speaker.language;
    const transcriptEn = await translate({
      text: heard.transcript, from: languageCode, to: "en-IN", gender: speaker.voice_gender, scope,
    });
    return await updateNote(note.id, {
      status: "ready", error: null, transcript: heard.transcript, transcript_en: transcriptEn, language_code: languageCode,
    });
  } catch (error) {
    const problem = toProblem(error);
    console.error(`Note failed: ${error instanceof Error ? error.name : "Unknown"}: ${problem.code}`);
    return updateNote(note.id, { status: "failed", error: problem.message });
  }
}
