import { detectAudio } from "@/lib/audio/detect";
import type { NoteResponse } from "@/lib/contract";
import { findMember } from "@/lib/db/families";
import { findNote, toNote, updateNote } from "@/lib/db/notes";
import { getAudio } from "@/lib/db/storage";
import { ApiProblem, notFound, readId, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { processNote } from "@/lib/server/notes";

export const maxDuration = 60;

/** A request that died halfway leaves a note on "transcribing". After this it can be tried again. */
const STUCK_MS = 2 * 60 * 1_000;

export const POST = route(async (request, { id }) => {
  const me = await requireMember(request);
  const note = await findNote(readId(id, "note"), me.family_id);
  const speaker = note && (await findMember(note.member_id, me.family_id));
  if (!note || !speaker || !note.audio_path) throw notFound("note");

  const isStuck = note.status !== "ready" && Date.now() - Date.parse(note.created_at) > STUCK_MS;
  if (note.status !== "failed" && !isStuck) {
    throw new ApiProblem("conflict", "This note does not need another try.");
  }

  await limit("retryByFamily", me.family_id);
  await updateNote(note.id, { status: "transcribing", error: null });
  const audio = await getAudio(note.audio_path);
  const contentType = detectAudio(audio)?.contentType ?? "audio/webm";
  const done = await processNote(note, speaker, audio, contentType);
  return Response.json({ note: toNote(done, new Set()) } satisfies NoteResponse);
});
