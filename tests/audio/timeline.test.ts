import { describe, expect, it } from "vitest";
import type { Segment } from "@/lib/contract";
import { clipWindow, readingSeconds } from "@/lib/player/timeline";

const words = (count: number) => Array.from({ length: count }, () => "word").join(" ");

describe("readingSeconds", () => {
  it("allows about two and a half words a second", () => {
    expect(readingSeconds(words(10))).toBe(4);
    expect(readingSeconds("  मेरी   खिड़की के बाहर आम के पेड़ पर बौर आ गया है। ")).toBeCloseTo(12 / 2.5);
  });

  it("never flashes past or lingers", () => {
    expect(readingSeconds("")).toBe(2.5);
    expect(readingSeconds("Hello")).toBe(2.5);
    expect(readingSeconds(words(200))).toBe(12);
  });
});

const segment = (kind: Segment["kind"], endMs: number | null = null, startMs = 0): Segment => ({
  id: "1",
  position: 0,
  kind,
  memberId: null,
  speakerName: "Asha",
  audioLanguage: "hi-IN",
  text: words(10),
  audioUrl: "https://audio.test/1",
  startMs,
  endMs,
});

describe("clipWindow", () => {
  it("plays the whole file when endMs is null, without a fade", () => {
    expect(clipWindow(segment("original_voice"), 9)).toEqual({ offset: 0, length: 9, fadeOut: 0 });
    expect(clipWindow(segment("host"), 3)).toEqual({ offset: 0, length: 3, fadeOut: 0 });
  });

  it("cuts an original voice at endMs and fades its last 1.2 seconds", () => {
    expect(clipWindow(segment("original_voice", 4_000), 9)).toEqual({ offset: 0, length: 4, fadeOut: 1.2 });
    expect(clipWindow(segment("original_voice", 6_000, 1_000), 9)).toEqual({ offset: 1, length: 5, fadeOut: 1.2 });
  });

  it("copes with a clip shorter than endMs", () => {
    expect(clipWindow(segment("original_voice", 4_000), 3)).toEqual({ offset: 0, length: 3, fadeOut: 1.2 });
    expect(clipWindow(segment("original_voice", 4_000), 1)).toEqual({ offset: 0, length: 1, fadeOut: 0.5 });
  });

  it("is empty when the file ends before startMs", () => {
    expect(clipWindow(segment("host", null, 5_000), 3)).toEqual({ offset: 3, length: 0, fadeOut: 0 });
  });
});
