import { randomUUID } from "node:crypto";
import { detectAudio, wavDurationMs } from "@/lib/audio/detect";
import { CreateNoteFields, MAX_NOTE_MS, type NoteResponse, type NotesResponse } from "@/lib/contract";
import { familyNotes, insertNote, toNote } from "@/lib/db/notes";
import { putAudio } from "@/lib/db/storage";
import { ApiProblem, requireMember, route } from "@/lib/server/http";
import { limit } from "@/lib/server/limits";
import { processNote } from "@/lib/server/notes";

/** Transcription and translation happen in this request. */
export const maxDuration = 60;

/** Vercel refuses bodies over 4.5 MB. A 28 second voice note is well under 1 MB. */
const MAX_BYTES = 4_000_000;

export const GET = route(async (request) => {
  const me = await requireMember(request);
  return Response.json({ notes: await familyNotes(me.family_id) } satisfies NotesResponse);
});

export const POST = route(async (request) => {
  const me = await requireMember(request);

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
