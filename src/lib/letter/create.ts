/** Keeps a photo of a letter and hands it to be read. */
import "server-only";
import { randomUUID } from "node:crypto";
import type { MemberRow } from "../db/families";
import { insertNote, type NoteRow } from "../db/notes";
import { putAudio } from "../db/storage";
import { SarvamError } from "../sarvam/errors";
import { startReading } from "../sarvam/read";
import { toProblem } from "../server/http";
import { limit } from "../server/limits";
import type { ImageType } from "./image";

const NOT_STARTED = "We could not read that photo just now. Please try again in a little while.";

export async function createLetter(me: MemberRow, bytes: Uint8Array, type: ImageType): Promise<NoteRow> {
  await limit("letterByMember", me.id);
  await limit("letterByFamily", me.family_id);

  // The photo goes where the recordings go: the same private bucket.
  const id = randomUUID();
  const path = `letters/${me.family_id}/${id}`;
  await putAudio(path, bytes, type.contentType);

  const note = { id, family_id: me.family_id, member_id: me.id, source: "letter", photo_path: path, duration_ms: 0 } as const;
  try {
    const jobId = await startReading({ bytes, ...type, noteId: id, familyId: me.family_id });
    return await insertNote({ ...note, status: "transcribing", job_id: jobId });
  } catch (error) {
    if (!(error instanceof SarvamError)) throw error;
    console.error(`Letter not started: ${error.kind}`);
    const isLimit = error.kind === "daily_limit" || error.kind === "no_credits";
    return insertNote({ ...note, status: "failed", error: isLimit ? toProblem(error).message : NOT_STARTED });
  }
}
