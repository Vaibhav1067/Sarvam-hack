import "server-only";
import type { EpisodeStatus, SegmentKind } from "../contract";
import { db, unwrap } from "./client";
import { usedNoteIds, type NoteRow } from "./notes";

export type EpisodeRow = {
  id: string; family_id: string; title: string | null; status: EpisodeStatus; script: unknown;
  call_member_id: string | null; call_reason: string | null; claimed_at: string | null; created_at: string;
};

export type SegmentRow = {
  id: string; episode_id: string; language: string; position: number; kind: SegmentKind;
  member_id: string | null; note_id: string | null; source_text: string | null; source_language: string | null;
  text: string; audio_path: string | null; end_ms: number | null;
  status: "pending" | "working" | "ready" | "failed"; attempts: number; claimed_at: string | null; error: string | null;
};

const UNFINISHED: EpisodeStatus[] = ["scripting", "voicing"];

/** The episode this family is still making. The database allows only one. */
export async function findUnfinishedEpisode(familyId: string): Promise<EpisodeRow | null> {
  return unwrap(await db().from("episodes").select().eq("family_id", familyId).in("status", UNFINISHED)
    .maybeSingle<EpisodeRow>());
}

/** Fails with a duplicate error when the family already has an unfinished episode. */
export async function insertEpisode(familyId: string): Promise<EpisodeRow> {
  return unwrap(await db().from("episodes").insert({ family_id: familyId }).select().single<EpisodeRow>());
}

/** Segments, note links and cached results go with it. */
export async function deleteEpisodes(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  unwrap(await db().from("episodes").delete().in("id", ids));
}

export async function addEpisodeNotes(episodeId: string, noteIds: string[]): Promise<void> {
  unwrap(await db().from("episode_notes").insert(noteIds.map((note_id) => ({ episode_id: episodeId, note_id }))));
}

/** Ready notes that are in no episode yet, newest first. */
export async function unusedReadyNotes(familyId: string, max: number): Promise<NoteRow[]> {
  const ready = unwrap(await db().from("notes").select().eq("family_id", familyId).eq("status", "ready")
    .order("created_at", { ascending: false }).limit(200).returns<NoteRow[]>());
  const used = await usedNoteIds(ready.map((note) => note.id));
  return ready.filter((note) => !used.has(note.id)).slice(0, max);
}

/** Those of these notes that belong to this family, in the order they were recorded. */
export async function familyNotesByIds(familyId: string, noteIds: string[]): Promise<NoteRow[]> {
  if (noteIds.length === 0) return [];
  return unwrap(await db().from("notes").select().eq("family_id", familyId).in("id", noteIds)
    .order("created_at").returns<NoteRow[]>());
}

/** Every listener's segments, each language in playing order. */
export async function listSegments(episodeId: string): Promise<SegmentRow[]> {
  return unwrap(await db().from("episode_segments").select().eq("episode_id", episodeId)
    .order("language").order("position").returns<SegmentRow[]>());
}

/** An episode, only if it belongs to this family. */
export async function findEpisode(id: string, familyId: string): Promise<EpisodeRow | null> {
  return unwrap(await db().from("episodes").select().eq("id", id).eq("family_id", familyId).maybeSingle<EpisodeRow>());
}

/** The notes of an episode, in the order they were recorded. */
export async function episodeNotes(episode: Pick<EpisodeRow, "id" | "family_id">): Promise<NoteRow[]> {
  const links = unwrap(await db().from("episode_notes").select("note_id").eq("episode_id", episode.id)
    .returns<{ note_id: string }[]>());
  return familyNotesByIds(episode.family_id, links.map((link) => link.note_id));
}

/** Lets one request write the script. False when someone else is doing it. */
export async function claimScript(episodeId: string, staleSeconds: number): Promise<boolean> {
  const claimed = unwrap(await db().rpc("claim_script", { p_episode: episodeId, p_stale_seconds: staleSeconds }));
  return (claimed as EpisodeRow[]).length > 0;
}

/** Changes an episode, but only while it is still in the status we saw. */
export async function updateEpisode(
  id: string, whileStatus: EpisodeStatus, change: Partial<EpisodeRow>,
): Promise<void> {
  unwrap(await db().from("episodes").update(change).eq("id", id).eq("status", whileStatus));
}

/** Puts in the whole plan, replacing whatever an earlier try left behind. */
export async function replaceSegments(
  episodeId: string, segments: Omit<SegmentRow, "id" | "attempts" | "claimed_at" | "error" | "episode_id">[],
): Promise<void> {
  unwrap(await db().from("episode_segments").delete().eq("episode_id", episodeId));
  unwrap(await db().from("episode_segments").insert(segments.map((s) => ({ ...s, episode_id: episodeId }))));
}

/**
 * Takes the next piece of audio work, the listener's language first. Two callers never get
 * the same piece. Null when there is nothing to take.
 */
export async function claimSegment(
  episodeId: string, language: string, staleSeconds: number, maxAttempts: number,
): Promise<SegmentRow | null> {
  const claimed = unwrap(await db().rpc("claim_segment", {
    p_episode: episodeId, p_language: language, p_stale_seconds: staleSeconds, p_max_attempts: maxAttempts,
  }));
  return (claimed as SegmentRow[])[0] ?? null;
}

export async function updateSegment(id: string, change: Partial<SegmentRow>): Promise<void> {
  unwrap(await db().from("episode_segments").update(change).eq("id", id));
}

/** Pieces whose worker vanished on their last try. Nobody will take them again. */
export async function failAbandonedSegments(
  episodeId: string, maxAttempts: number, staleSeconds: number,
): Promise<void> {
  unwrap(await db().from("episode_segments")
    .update({ status: "failed", claimed_at: null, error: "This part could not be made." })
    .eq("episode_id", episodeId).eq("status", "working").gte("attempts", maxAttempts)
    .lt("claimed_at", new Date(Date.now() - staleSeconds * 1_000).toISOString()));
}

/** Gives failed pieces their tries back. Ready pieces are left alone. */
export async function resetFailedSegments(episodeId: string): Promise<void> {
  unwrap(await db().from("episode_segments")
    .update({ status: "pending", attempts: 0, claimed_at: null, error: null })
    .eq("episode_id", episodeId).eq("status", "failed"));
}

/** A family's episodes, newest first. */
export async function listEpisodes(familyId: string, max = 50): Promise<EpisodeRow[]> {
  return unwrap(await db().from("episodes").select().eq("family_id", familyId)
    .order("created_at", { ascending: false }).limit(max).returns<EpisodeRow[]>());
}

/** Lets go of the script, whatever happened to the episode meanwhile. */
export async function releaseScript(episodeId: string): Promise<void> {
  unwrap(await db().from("episodes").update({ claimed_at: null }).eq("id", episodeId));
}

export async function episodeIdsUsingNote(noteId: string): Promise<string[]> {
  const links = unwrap(await db().from("episode_notes").select("episode_id").eq("note_id", noteId)
    .returns<{ episode_id: string }[]>());
  return links.map((link) => link.episode_id);
}

/**
 * Stops any new work on these episodes: the script cannot be claimed any more, and every
 * piece not yet being made is left with no tries.
 */
export async function stopEpisodes(ids: string[], maxAttempts: number): Promise<void> {
  if (ids.length === 0) return;
  unwrap(await db().from("episodes").update({ status: "failed" }).in("id", ids).in("status", UNFINISHED));
  unwrap(await db().from("episode_segments").update({ status: "failed", attempts: maxAttempts, claimed_at: null })
    .in("episode_id", ids).in("status", ["pending", "failed"]));
}

/** Whether a request that started lately may still be writing or voicing one of these. */
export async function hasWorkInFlight(ids: string[], staleSeconds: number): Promise<boolean> {
  if (ids.length === 0) return false;
  const since = new Date(Date.now() - staleSeconds * 1_000).toISOString();
  const scripts = unwrap(await db().from("episodes").select("id").in("id", ids).gt("claimed_at", since)
    .returns<{ id: string }[]>());
  const pieces = unwrap(await db().from("episode_segments").select("id").in("episode_id", ids)
    .eq("status", "working").gt("claimed_at", since).returns<{ id: string }[]>());
  return scripts.length + pieces.length > 0;
}

/** Stored audio made from a note, or made for any of these episodes. */
export async function madeAudioPaths(noteId: string, episodeIds: string[]): Promise<string[]> {
  const ofNote = unwrap(await db().from("ai_cache").select("audio_path").eq("note_id", noteId)
    .returns<{ audio_path: string | null }[]>());
  const ofEpisodes = episodeIds.length === 0 ? [] : unwrap(await db().from("ai_cache").select("audio_path")
    .in("episode_id", episodeIds).returns<{ audio_path: string | null }[]>());
  return [...ofNote, ...ofEpisodes].flatMap((row) => row.audio_path ?? []);
}

/** Its cached results go with it. */
export async function deleteNoteRow(noteId: string, familyId: string): Promise<void> {
  unwrap(await db().from("notes").delete().eq("id", noteId).eq("family_id", familyId));
}
