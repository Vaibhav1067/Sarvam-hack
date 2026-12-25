import type { NoteResponse } from "@/lib/contract";
import { toNote } from "@/lib/db/notes";
import { createLetter } from "@/lib/letter/create";
import { detectImage } from "@/lib/letter/image";
import { ApiProblem, requireMember, route } from "@/lib/server/http";

export const maxDuration = 60;

/** Vercel refuses bodies over 4.5 MB. The browser shrinks photos well below this. */
const MAX_BYTES = 4_000_000;

export const POST = route(async (request) => {
  const me = await requireMember(request);

  const form = await request.formData().catch(() => null);
  const file = form?.get("photo");
  if (!(file instanceof Blob)) throw new ApiProblem("invalid_request", "The photo is missing. Please choose it again.");
  if (file.size > MAX_BYTES) throw new ApiProblem("invalid_request", "That photo is too large. Please choose a smaller one.");

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImage(bytes);
  if (!type) throw new ApiProblem("invalid_request", "That file is not a photo we can use. Please take or choose a picture.");

  const note = await createLetter(me, bytes, type);
  return Response.json({ note: toNote(note, new Set()) } satisfies NoteResponse, { status: 201 });
});
