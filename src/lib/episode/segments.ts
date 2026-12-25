import type { Language, SegmentKind } from "../contract";
import type { Script } from "./script";

/** What the planner needs to know about a note. */
export type PlanNote = {
  id: string;
  memberId: string;
  /** What Saaras heard. */
  language: string;
  /** In the speaker's own language. */
  transcript: string;
  english: string | null;
  audioPath: string | null;
  durationMs: number;
};

export type PlannedSegment = {
  position: number;
  kind: SegmentKind;
  memberId: string | null;
  noteId: string | null;
  status: "pending" | "ready";
  /** What the listener reads until the audio is made. */
  text: string;
  /** What to translate and speak, and the language it is written in. Null for recordings. */
  sourceText: string | null;
  sourceLanguage: string | null;
  audioPath: string | null;
  endMs: number | null;
};

/** How much of the real voice plays before the translation. */
const CLIP_MS = 4_000;
/** A recording this short is played whole: cutting a second off would only sound broken. */
const SHORT_MS = 5_000;

type Part = Omit<PlannedSegment, "position">;

/** A piece that still has to be spoken. */
const pending = (
  kind: SegmentKind, sourceText: string, sourceLanguage: string,
  about: { memberId?: string; noteId?: string; text?: string } = {},
): Part => ({
  kind, memberId: about.memberId ?? null, noteId: about.noteId ?? null, status: "pending",
  text: about.text ?? sourceText, sourceText, sourceLanguage, audioPath: null, endMs: null,
});

/** The real voice, then, for a listener who needs it, the same words in their language. */
function noteParts(note: PlanNote, language: Language): Part[] {
  const isUnderstood = note.language === language;
  const about = { memberId: note.memberId, noteId: note.id };
  const parts: Part[] = [];

  if (note.audioPath) {
    parts.push({
      ...about, kind: "original_voice", status: "ready", text: note.transcript,
      sourceText: null, sourceLanguage: null, audioPath: note.audioPath,
      endMs: isUnderstood || note.durationMs <= SHORT_MS ? null : CLIP_MS,
    });
    if (isUnderstood) return parts;
  }

  // English listeners get the English made when the note arrived, so it is not paid for twice.
  const [source, from] = language === "en-IN" && note.english
    ? [note.english, "en-IN"]
    : [note.transcript, note.language];
  const readable = isUnderstood ? note.transcript : (note.english ?? note.transcript);
  parts.push(pending("translated_voice", source, from, { ...about, text: readable }));
  return parts;
}

/** Everything one listener hears, in order. Host lines are written in English. */
export function planSegments(script: Script, notes: PlanNote[], language: Language): PlannedSegment[] {
  const byId = new Map(notes.map((note) => [note.id, note]));
  const parts: Part[] = [pending("host", script.intro, "en-IN")];

  for (const item of script.items) {
    const note = byId.get(item.noteId);
    if (!note) continue;
    parts.push(pending("host", item.hostLines.join(" "), "en-IN", { noteId: note.id }), ...noteParts(note, language));
  }
  // The reason to call keeps its own line, so that the call screen can show it translated.
  parts.push(pending("outro", `${script.outro}\n${script.callReason}`, "en-IN"));

  return parts.map((part, position) => ({ position, ...part }));
}
