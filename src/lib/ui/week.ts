/** What has happened in the family over the last seven days, and what is still missing. */
import { MAX_EPISODE_NOTES, MIN_EPISODE_NOTES, type Member, type Note } from "../contract";
import { plural } from "./format";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const isThisWeek = (note: Note, now: number) => now - Date.parse(note.createdAt) <= WEEK_MS;

export function splitByWeek(notes: Note[], now: number): { thisWeek: Note[]; earlier: Note[] } {
  return {
    thisWeek: notes.filter((note) => isThisWeek(note, now)),
    earlier: notes.filter((note) => !isThisWeek(note, now)),
  };
}

export function recordedThisWeek(notes: Note[], now: number): Set<string> {
  return new Set(
    notes.filter((note) => note.status !== "failed" && isThisWeek(note, now)).map((note) => note.memberId),
  );
}

export function episodeReadiness(notes: Note[], members: Member[], now: number): { canMake: boolean; message: string } {
  const fresh = notes.filter((note) => note.status === "ready" && note.isNew).length;
  if (fresh > MAX_EPISODE_NOTES) {
    return {
      canMake: true,
      message: `${fresh} new voice notes are waiting. The newest ${MAX_EPISODE_NOTES} go into the show.`,
    };
  }
  if (fresh >= MIN_EPISODE_NOTES) return { canMake: true, message: `${fresh} new voice notes are ready for the show.` };

  const pending = notes.filter((note) => note.status === "uploaded" || note.status === "transcribing").length;
  if (fresh + pending >= MIN_EPISODE_NOTES) {
    return { canMake: false, message: "A note is still being written down. This takes a moment." };
  }

  const recorded = recordedThisWeek(notes, now);
  const quiet = members.filter((member) => !recorded.has(member.id)).map((member) => member.relation);
  const ask = quiet.length > 0 ? ` Ask ${quiet.slice(0, 2).join(" or ")} to record one.` : " Record one more.";
  return { canMake: false, message: `You need ${plural(MIN_EPISODE_NOTES - fresh, "more voice note")}.${ask}` };
}
