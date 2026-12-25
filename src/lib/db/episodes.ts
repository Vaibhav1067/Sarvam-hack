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
