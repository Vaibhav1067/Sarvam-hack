import type { NotesResponse } from "@/lib/contract";
import { familyNotes } from "@/lib/db/notes";
import { deleteNote } from "@/lib/episode/deleteNote";
import { readId, requireMember, route } from "@/lib/server/http";

export const DELETE = route(async (request, { id }) => {
  const me = await requireMember(request);
  await deleteNote(me, readId(id, "note"));
  return Response.json({ notes: await familyNotes(me.family_id) } satisfies NotesResponse);
});
