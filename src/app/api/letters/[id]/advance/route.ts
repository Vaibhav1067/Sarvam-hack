import type { NoteResponse } from "@/lib/contract";
import { findNote, toNote } from "@/lib/db/notes";
import { advanceLetter } from "@/lib/letter/advance";
import { notFound, readId, requireMember, route } from "@/lib/server/http";

export const maxDuration = 60;

export const POST = route(async (request, { id }) => {
  const me = await requireMember(request);
  const note = await findNote(readId(id, "letter"), me.family_id);
  if (note?.source !== "letter") throw notFound("letter");
  const now = await advanceLetter(note);
  return Response.json({ note: toNote(now, new Set()) } satisfies NoteResponse);
});
