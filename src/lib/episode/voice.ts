import "server-only";
import type { Language } from "../contract";
import { familyNotesByIds, updateSegment, type EpisodeRow, type SegmentRow } from "../db/episodes";
import { findMember, type MemberRow } from "../db/families";
import { SarvamError, type SarvamErrorKind } from "../sarvam/errors";
import { speak } from "../sarvam/speak";
import { translate } from "../sarvam/translate";
import { hostVoice, memberVoice } from "../sarvam/voices";
import { LANGUAGE_NAMES } from "./progress";

/** The note a segment is about, and the family member it is about, if any. */
async function aboutOf(segment: SegmentRow, familyId: string) {
  const [note] = segment.note_id ? await familyNotesByIds(familyId, [segment.note_id]) : [];
  const memberId = segment.member_id ?? note?.member_id;
  return { note, person: memberId ? await findMember(memberId, familyId) : null };
}

const listenersOf = (segment: SegmentRow) => `for ${LANGUAGE_NAMES[segment.language as Language]} listeners`;

/** What was just made, in words for the person watching. */
function describe(segment: SegmentRow, person: MemberRow | null, noteLanguage?: string | null): string {
  const listeners = listenersOf(segment);
  if (segment.kind === "outro") return `Recorded the goodbye ${listeners}`;
  if (!person) return `Recorded the welcome ${listeners}`;
  if (segment.kind === "host") return `Introduced ${person.relation} ${listeners}`;
  // English listeners hear the English made when the note arrived: still a translation.
  const isTranslated = (noteLanguage ?? person.language) !== segment.language;
  return isTranslated ? `Translated ${person.relation} ${listeners}` : `Gave ${person.relation} a voice ${listeners}`;
}

function describeFailure(segment: SegmentRow, person: MemberRow | null): string {
  const part = segment.kind === "outro" ? "the goodbye" : person ? `${person.relation}'s part` : "the welcome";
  return `Could not make ${part} ${listenersOf(segment)}`;
}

/** Translates if needed, speaks, and saves. */
async function makeAudio(episode: EpisodeRow, segment: SegmentRow, person: MemberRow | null): Promise<void> {
  const familyId = episode.family_id;
  const language = segment.language as Language;
  const isMembersVoice = segment.kind === "translated_voice";
  // A person's words are filed under their note, the host's under the episode, so that
  // deleting either one can delete everything made from it.
  const scope = isMembersVoice && segment.note_id
    ? { familyId, noteId: segment.note_id }
    : { familyId, episodeId: episode.id };
  const gender = isMembersVoice ? person?.voice_gender : undefined;

  // Line by line, so that the reason to call stays on its own line.
  const lines: string[] = [];
  for (const line of (segment.source_text ?? segment.text).split("\n")) {
    const translated = await translate({ text: line, from: segment.source_language ?? language, to: language, gender, scope });
    lines.push(translated.replace(/\s+/g, " ").trim());
  }
  const text = lines.join("\n");
  // Kept before speaking, so that there is something to read even if that fails.
  await updateSegment(segment.id, { text });

  const speaker = isMembersVoice ? memberVoice(language, gender ?? "female") : hostVoice(language);
  const audioPath = await speak({ text, language, speaker, scope });
  await updateSegment(segment.id, { status: "ready", audio_path: audioPath, error: null, claimed_at: null });
}

/** Problems that are not the segment's fault, and that stop all work for now. */
const STOPS: SarvamErrorKind[] = ["daily_limit", "no_credits", "auth"];

/**
 * Makes the audio of a claimed segment and returns a message saying what happened. A
 * segment that fails is marked so. When all work has to stop, the segment is handed back
 * without counting the try, and the problem is thrown to the person.
 */
export async function voiceSegment(episode: EpisodeRow, segment: SegmentRow): Promise<string> {
  const { note, person } = await aboutOf(segment, episode.family_id);
  try {
    await makeAudio(episode, segment, person);
    return describe(segment, person, note?.language_code);
  } catch (error) {
    if (error instanceof SarvamError && STOPS.includes(error.kind)) {
      await updateSegment(segment.id, { status: "pending", attempts: segment.attempts - 1, claimed_at: null });
      throw error;
    }
    const reason = error instanceof SarvamError ? error.message : "This part could not be made.";
    console.error(`Segment failed: ${error instanceof Error ? error.name : "Unknown"}: ${reason}`);
    await updateSegment(segment.id, { status: "failed", error: reason, claimed_at: null });
    return describeFailure(segment, person);
  }
}
