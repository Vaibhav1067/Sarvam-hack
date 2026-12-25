import { describe, expect, it } from "vitest";
import type { Script } from "@/lib/episode/script";
import { planSegments, type PlanNote } from "@/lib/episode/segments";

const SCRIPT: Script = {
  title: "Pickle and trains",
  intro: "Welcome home.",
  items: [
    { noteId: "hindi", hostLines: ["To the kitchen.", "Here is Asha."] },
    { noteId: "tamil", hostLines: ["Here is Ravi."] },
  ],
  outro: "Goodbye.",
  callMemberId: "dadi",
  callReason: "Ask about the pickle.",
};

const HINDI: PlanNote = {
  id: "hindi", memberId: "dadi", language: "hi-IN", transcript: "अचार बनाया।", english: "I made pickle.",
  audioPath: "notes/f/hindi.webm", durationMs: 12_000,
};
const TAMIL: PlanNote = {
  id: "tamil", memberId: "appa", language: "ta-IN", transcript: "ரயில் தாமதம்.", english: "The train was late.",
  audioPath: "notes/f/tamil.m4a", durationMs: 20_000,
};

const hostSegment = (sourceText: string, noteId: string | null, kind = "host") => ({
  kind, memberId: null, noteId, status: "pending", text: sourceText, sourceText, sourceLanguage: "en-IN",
  audioPath: null, endMs: null,
});

describe("segments for a listener who speaks the note's language", () => {
  const segments = planSegments(SCRIPT, [TAMIL, HINDI], "hi-IN");

  it("play in the script's order, with the outro last", () => {
    expect(segments.map((s) => [s.position, s.kind, s.noteId])).toEqual([
      [0, "host", null],
      [1, "host", "hindi"], [2, "original_voice", "hindi"],
      [3, "host", "tamil"], [4, "original_voice", "tamil"], [5, "translated_voice", "tamil"],
      [6, "outro", null],
    ]);
  });

  it("play the whole recording and generate nothing for it", () => {
    expect(segments[2]).toEqual({
      position: 2, kind: "original_voice", memberId: "dadi", noteId: "hindi", status: "ready",
      text: "अचार बनाया।", sourceText: null, sourceLanguage: null, audioPath: HINDI.audioPath, endMs: null,
    });
  });

  it("join the host lines of a note into one piece", () => {
    expect(segments[0]).toEqual({ position: 0, ...hostSegment("Welcome home.", null) });
    expect(segments[1]).toEqual({ position: 1, ...hostSegment("To the kitchen. Here is Asha.", "hindi") });
  });

  it("keep the reason to call on its own line of the outro", () => {
    expect(segments[6]).toEqual({ position: 6, ...hostSegment("Goodbye.\nAsk about the pickle.", null, "outro") });
  });
});

describe("segments for a listener who speaks another language", () => {
  const forNote = (note: PlanNote, language: "ta-IN" | "en-IN") =>
    planSegments(SCRIPT, [HINDI, TAMIL], language).filter((s) => s.noteId === note.id && s.kind !== "host");

  it("play the first 4 seconds of the real voice, then the words in their language", () => {
    expect(forNote(HINDI, "ta-IN")).toEqual([
      expect.objectContaining({ kind: "original_voice", status: "ready", endMs: 4_000, audioPath: HINDI.audioPath }),
      {
        position: 3, kind: "translated_voice", memberId: "dadi", noteId: "hindi", status: "pending",
        text: "I made pickle.", sourceText: "अचार बनाया।", sourceLanguage: "hi-IN", audioPath: null, endMs: null,
      },
    ]);
  });

  it.each([[5_000, null], [5_001, 4_000]])("play a recording of %i ms to %s", (durationMs, endMs) => {
    const [original] = planSegments(SCRIPT, [{ ...HINDI, durationMs }, TAMIL], "ta-IN")
      .filter((s) => s.kind === "original_voice");
    expect(original!.endMs).toBe(endMs);
  });

  it("give English listeners the English we already have", () => {
    expect(forNote(HINDI, "en-IN")[1]).toMatchObject({
      kind: "translated_voice", text: "I made pickle.", sourceText: "I made pickle.", sourceLanguage: "en-IN",
    });
  });
});

describe("a note from a phone call, which has no recording", () => {
  const PHONE: PlanNote = { ...HINDI, audioPath: null, durationMs: 0 };
  const spoken = (language: "hi-IN" | "ta-IN") =>
    planSegments(SCRIPT, [PHONE, TAMIL], language).filter((s) => s.noteId === "hindi" && s.kind !== "host");

  it("is spoken in the same language from the words themselves", () => {
    expect(spoken("hi-IN")).toEqual([expect.objectContaining({
      kind: "translated_voice", status: "pending", text: "अचार बनाया।", sourceText: "अचार बनाया।", sourceLanguage: "hi-IN",
    })]);
  });

  it("is spoken translated to everyone else", () => {
    expect(spoken("ta-IN")).toEqual([expect.objectContaining({
      kind: "translated_voice", sourceText: "अचार बनाया।", sourceLanguage: "hi-IN", text: "I made pickle.",
    })]);
  });
});
