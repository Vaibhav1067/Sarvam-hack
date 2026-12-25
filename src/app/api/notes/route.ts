import { randomUUID } from "node:crypto";
import type { NoteResponse, NotesResponse } from "@/lib/contract";
import { familyNotes, insertNote, toNote } from "@/lib/db/notes";
import { putAudio } from "@/lib/db/storage";
import { ApiProblem, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { processNote } from "@/lib/server/notes";
import { readRecording } from "@/lib/server/recording";

/** Transcription and translation happen in this request. */
export const maxDuration = 60;

export const GET = route(async (request) => {
  const me = await requireMember(request);
  return Response.json({ notes: await familyNotes(me.family_id) } satisfies NotesResponse);
});

export const POST = route(async (request) => {
  const me = await requireMember(request);

  const { audio, type, durationMs } = await readRecording(request);

  await limit("noteByMember", me.id);
  await limit("noteByFamily", me.family_id);

  // The recording is safe in storage before anything that can fail.
  const id = randomUUID();
  const path = `notes/${me.family_id}/${id}.${type.extension}`;
  await putAudio(path, audio, type.contentType);
  const note = await insertNote({
    id, family_id: me.family_id, member_id: me.id, source: "recording",
    audio_path: path, duration_ms: durationMs, status: "transcribing",
  });

  const done = await processNote(note, me, audio, type.contentType);
  return Response.json({ note: toNote(done, new Set()) } satisfies NoteResponse, { status: 201 });
});
