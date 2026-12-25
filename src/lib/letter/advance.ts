/**
 * Looks once whether a letter has been read, and if so makes a note of its words. The
 * browser calls it until the note is ready or failed, so it must be safe to call twice and
 * from two devices at once.
 */
import "server-only";
import { db, unwrap } from "../db/client";
import { findMember, type MemberRow } from "../db/families";
import { findNote, type NoteRow } from "../db/notes";
import { SarvamError } from "../sarvam/errors";
import { checkReading, type Reading } from "../sarvam/read";
import { splitText } from "../sarvam/text";
import { translate } from "../sarvam/translate";
import { notFound, toProblem } from "../server/http";
import { languageOfText } from "../typedLanguage";

const MAX_CHARACTERS = 900;
const GIVE_UP_MS = 10 * 60 * 1_000;

const UNREADABLE = "We could not read that photo. Please try again with a clear, bright one.";
const NO_WORDS = "We could not find any words in that photo. Please try one where the writing is clear.";

/** A long letter is cut where a sentence ends, so that the episode stays short. */
const shorten = (text: string) =>
  text.length <= MAX_CHARACTERS ? text : (splitText(text, MAX_CHARACTERS)[0] ?? "").slice(0, MAX_CHARACTERS);

/** The note as it is now, after another request got there first. */
async function current(note: NoteRow): Promise<NoteRow> {
  const found = await findNote(note.id, note.family_id);
  if (!found) throw notFound("letter");
  return found;
}

/** Changes a note only while it is being read. With "unread", only before its words are taken. */
async function whileReading(note: NoteRow, change: Partial<NoteRow>, unread = false): Promise<NoteRow | null> {
  const query = db().from("notes").update(change).eq("id", note.id).eq("status", "transcribing");
  return unwrap(await (unread ? query.is("transcript", null) : query).select().maybeSingle<NoteRow>());
}

const fail = async (note: NoteRow, error: string) =>
  (await whileReading(note, { status: "failed", error })) ?? current(note);

async function translateWords(note: NoteRow, speaker: MemberRow, text: string, language: string): Promise<NoteRow> {
  let transcriptEn: string;
  try {
    transcriptEn = await translate({
      text, from: language, to: "en-IN", gender: speaker.voice_gender,
      scope: { familyId: note.family_id, noteId: note.id },
    });
  } catch (error) {
    const problem = toProblem(error);
    console.error(`Letter failed: ${error instanceof Error ? error.name : "Unknown"}: ${problem.code}`);
    return fail(note, problem.message);
  }
  const done = unwrap(await db().from("notes").update({ status: "ready", error: null, transcript_en: transcriptEn })
    .eq("id", note.id).select().maybeSingle<NoteRow>());
  return done ?? current(note);
}

export async function advanceLetter(note: NoteRow): Promise<NoteRow> {
  if (note.status !== "transcribing") return note;
  const isLate = Date.now() - Date.parse(note.created_at) > GIVE_UP_MS;
  // Another request has the words and is translating them. If it died, the time runs out.
  if (note.transcript !== null) return isLate ? fail(note, UNREADABLE) : note;
  const speaker = await findMember(note.member_id, note.family_id);
  if (!speaker || !note.job_id) return fail(note, UNREADABLE);

  let reading: Reading;
  try {
    reading = await checkReading(note.job_id);
  } catch (error) {
    // Sarvam does not know the job, or has not answered for too long.
    if (isLate || (error instanceof SarvamError && error.kind === "bad_request")) return fail(note, UNREADABLE);
    throw error;
  }
  if (reading.state !== "read") return reading.state === "failed" || isLate ? fail(note, UNREADABLE) : note;

  const text = shorten(reading.text);
  if (!/\p{L}/u.test(text)) return fail(note, NO_WORDS);
  const language = languageOfText(text, speaker.language);
  // Only one request can take the words, so only one pays for the translation.
  const taken = await whileReading(note, { transcript: text, language_code: language }, true);
  return taken ? translateWords(taken, speaker, text, language) : current(note);
}
