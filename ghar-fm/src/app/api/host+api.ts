/** This week's notes in, the host's script out. */
import { route, words } from "../../server/door";
import { hostScript } from "../../server/host";

export const POST = route(async (body) => {
  const notes = (Array.isArray(body.notes) ? (body.notes as { name: unknown; text: unknown; me?: unknown; mood?: unknown; worried?: unknown }[]) : []).slice(0, 8)
    .map((note) => ({ name: words(note.name, 24), text: words(note.text, 600), me: !!note.me, worried: note.worried === true, serious: note.mood === "serious" }));
  return hostScript(notes, typeof body.bonus === "string" ? body.bonus.slice(0, 120) : undefined);
}, { guests: true });
