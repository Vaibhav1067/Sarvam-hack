import "server-only";
import {
  deleteEpisodes, deleteNoteRow, episodeIdsUsingNote, hasWorkInFlight, madeAudioPaths, stopEpisodes,
} from "../db/episodes";
import type { MemberRow } from "../db/families";
import { findNote } from "../db/notes";
import { deleteAudio } from "../db/storage";
import { ApiProblem, notFound } from "../server/http";
import { MAX_ATTEMPTS, STALE_SECONDS } from "./progress";

/**
 * Removes a note and everything made from it: the episodes it was in, all cached results
 * and audio made from the note or those episodes, and the recording or photo.
 */
export async function deleteNote(me: MemberRow, noteId: string): Promise<void> {
  const note = await findNote(noteId, me.family_id);
  if (!note) throw notFound("note");
  // Someone who told a story by phone has no app, so anyone in the family can remove it for them.
  if (note.source !== "phone" && note.member_id !== me.id) {
    const who = note.source === "letter" ? "added this letter" : "recorded this note";
    throw new ApiProblem("conflict", `Only the person who ${who} can delete it.`);
  }

  const episodeIds = await episodeIdsUsingNote(note.id);
  // Nothing new may be made from the note. What a request is making right now would turn
  // up after the delete, so that has to finish first.
  await stopEpisodes(episodeIds, MAX_ATTEMPTS);
  if (await hasWorkInFlight(episodeIds, STALE_SECONDS)) {
    throw new ApiProblem("conflict", "An episode with this note is being made right now. Please try again in a minute.");
  }

  // Files before rows: the rows say which files there are, so a failure can be tried again.
  const made = await madeAudioPaths(note.id, episodeIds);
  const own = [note.audio_path, note.photo_path].filter((path) => path !== null);
  await deleteAudio([...own, ...made]);
  await deleteEpisodes(episodeIds);
  await deleteNoteRow(note.id, me.family_id);
}
