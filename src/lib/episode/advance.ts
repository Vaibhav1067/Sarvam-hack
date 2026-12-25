import "server-only";
import {
  LANGUAGES, MIN_EPISODE_NOTES, type AdvanceEpisodeRequest, type EpisodeProgress,
} from "../contract";
import {
  claimScript, claimSegment, episodeNotes, failAbandonedSegments, findEpisode, listSegments, releaseScript,
  replaceSegments, updateEpisode,
  type EpisodeRow, type SegmentRow,
} from "../db/episodes";
import { listMembers, type MemberRow } from "../db/families";
import type { NoteRow } from "../db/notes";
import { notFound } from "../server/http";
import { moodOf } from "../server/notes";
import { MAX_ATTEMPTS, progressOf, STALE_SECONDS } from "./progress";
import { retryFailed } from "./retry";
import { writeScript } from "./script";
import { planSegments, type PlanNote } from "./segments";
import { voiceSegment } from "./voice";

/** How long a new episode may be without notes before it is taken to be broken. */
const BROKEN_AFTER_MS = 60_000;

const wordsOf = (note: NoteRow) => note.transcript ?? note.transcript_en ?? "";

const toPlanNote = (note: NoteRow, speaker: MemberRow): PlanNote => ({
  id: note.id,
  memberId: note.member_id,
  language: note.language_code ?? speaker.language,
  transcript: wordsOf(note),
  english: note.transcript_en,
  audioPath: note.audio_path,
  durationMs: note.duration_ms,
});

async function writeShow(episode: EpisodeRow, notes: NoteRow[]): Promise<void> {
  const members = await listMembers(episode.family_id);
  const memberById = new Map(members.map((member) => [member.id, member]));
  const speakerOf = (note: NoteRow) => memberById.get(note.member_id)!;

  const moods = await Promise.all(notes.map(moodOf));
  const script = await writeScript(notes.map((note, index) => ({
    id: note.id,
    memberId: note.member_id,
    name: speakerOf(note).name,
    relation: speakerOf(note).relation,
    transcript: wordsOf(note),
    english: note.transcript_en ?? wordsOf(note),
    mood: moods[index],
    hasPhone: speakerOf(note).phone !== null,
    fromLetter: note.source === "letter",
  })), { familyId: episode.family_id, episodeId: episode.id });

  const languages = LANGUAGES.filter((language) => members.some((member) => member.language === language));
  const planNotes = notes.map((note) => toPlanNote(note, speakerOf(note)));
  await replaceSegments(episode.id, languages.flatMap((language) =>
    planSegments(script, planNotes, language).map((segment) => ({
      language,
      position: segment.position,
      kind: segment.kind,
      member_id: segment.memberId,
      note_id: segment.noteId,
      status: segment.status,
      text: segment.text,
      source_text: segment.sourceText,
      source_language: segment.sourceLanguage,
      audio_path: segment.audioPath,
      end_ms: segment.endMs,
    }))));

  await updateEpisode(episode.id, "scripting", {
    status: "voicing",
    title: script.title,
    script,
    call_member_id: script.callMemberId,
    call_reason: script.callReason,
  });
}

async function scriptStep(episode: EpisodeRow): Promise<EpisodeProgress> {
  const current = async (message: string) =>
    progressOf((await findEpisode(episode.id, episode.family_id)) ?? episode, message);
  if (!(await claimScript(episode.id, STALE_SECONDS))) return current("Writing the script");

  try {
    const notes = await episodeNotes(episode);
    if (notes.length < MIN_EPISODE_NOTES) {
      // The request that made it died before adding the notes, or is still adding them.
      const isBroken = Date.now() - Date.parse(episode.created_at) > BROKEN_AFTER_MS;
      if (isBroken) await updateEpisode(episode.id, "scripting", { status: "failed" });
      await releaseScript(episode.id);
      return current(isBroken ? "This episode could not be made. Please start a new one." : "Getting your episode ready");
    }
    await writeShow(episode, notes);
    await releaseScript(episode.id);
    return current("Wrote the script");
  } catch (error) {
    // Free the script, so that the next try does not have to wait.
    await releaseScript(episode.id);
    throw error;
  }
}

const isWaiting = (segment: SegmentRow) =>
  segment.status === "pending" || segment.status === "working" ||
  (segment.status === "failed" && segment.attempts < MAX_ATTEMPTS);

/** Enough of the show can be heard when every language has at least half of its pieces. */
const isGoodEnough = (segments: SegmentRow[]) =>
  [...new Set(segments.map((s) => s.language))].every((language) => {
    const own = segments.filter((s) => s.language === language);
    return own.filter((s) => s.status === "ready").length * 2 >= own.length;
  });

const FINISHED = {
  ready: "Your episode is ready",
  failed: "This episode could not be finished. You can try again.",
} as const;

/** Closes the episode once nothing is left to do, and says where it stands. */
async function settle(episode: EpisodeRow, done: string): Promise<EpisodeProgress> {
  await failAbandonedSegments(episode.id, MAX_ATTEMPTS, STALE_SECONDS);
  const segments = await listSegments(episode.id);
  if (!segments.some(isWaiting)) {
    // Only from "voicing", so that a finished episode is never overwritten.
    await updateEpisode(episode.id, "voicing", { status: isGoodEnough(segments) ? "ready" : "failed" });
  }
  const current = (await findEpisode(episode.id, episode.family_id)) ?? episode;
  return progressOf(current, current.status === "ready" || current.status === "failed" ? FINISHED[current.status] : done);
}

async function voiceStep(episode: EpisodeRow, language: string): Promise<EpisodeProgress> {
  const segment = await claimSegment(episode.id, language, STALE_SECONDS, MAX_ATTEMPTS);
  if (!segment) return settle(episode, "Still making the last pieces");
  return settle(episode, await voiceSegment(episode, segment));
}

/** Does one piece of work on an episode. Safe to call twice, and from several devices. */
export async function advanceEpisode(
  me: MemberRow, episodeId: string, input: AdvanceEpisodeRequest,
): Promise<EpisodeProgress> {
  const found = await findEpisode(episodeId, me.family_id);
  if (!found) throw notFound("episode");
  const episode = input.retryFailed ? await retryFailed(found) : found;
  if (episode.status === "scripting") return scriptStep(episode);
  if (episode.status === "voicing") return voiceStep(episode, input.language);
  return progressOf(episode, FINISHED[episode.status]);
}
