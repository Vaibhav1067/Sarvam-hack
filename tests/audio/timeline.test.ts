import { describe, expect, it } from "vitest";
import type { Segment } from "@/lib/contract";
import { buildTimeline, clipWindow, gapSeconds, readingSeconds } from "@/lib/player/timeline";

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

const spoken = (kind: Segment["kind"], endMs: number | null, seconds: number, hasAudio = true) => ({
  segment: segment(kind, endMs),
  seconds,
  hasAudio,
});

describe("gapSeconds", () => {
  const excerpt = spoken("original_voice", 4_000, 4);
  const translation = spoken("translated_voice", null, 6);

  it("starts the translation half a second before the excerpt ends", () => {
    expect(gapSeconds(excerpt, translation)).toBe(-0.5);
  });

  it("pauses briefly between other parts", () => {
    expect(gapSeconds(spoken("host", null, 3), excerpt)).toBe(0.35);
    expect(gapSeconds(translation, spoken("outro", null, 3))).toBe(0.35);
    expect(gapSeconds(spoken("original_voice", null, 9), spoken("host", null, 3))).toBe(0.35);
    expect(gapSeconds(excerpt, spoken("host", null, 3))).toBe(0.35);
  });

  it("does not overlap a part that is only text", () => {
    expect(gapSeconds(excerpt, { ...translation, hasAudio: false })).toBe(0.35);
    expect(gapSeconds({ ...excerpt, hasAudio: false }, translation)).toBe(0.35);
  });

  it("never overlaps more than half of a very short excerpt", () => {
    expect(gapSeconds({ ...excerpt, seconds: 0.6 }, translation)).toBe(-0.3);
  });
});

describe("buildTimeline", () => {
  const part = (kind: Segment["kind"], extra: Partial<Segment> = {}) => ({ ...segment(kind), ...extra });
  const parts = [
    part("host"),
    part("original_voice", { endMs: 4_000 }),
    part("translated_voice"),
    part("outro", { audioUrl: null }),
  ];

  it("estimates an episode before any audio has arrived", () => {
    // host reads 4 s, excerpt 4 s, translation 4 s overlapping 0.5 s, outro 4 s of text.
    expect(buildTimeline(parts, new Map())).toEqual({
      starts: [0, 4.35, 7.85, 12.2],
      total: 16.2,
    });
  });

  it("uses real lengths once they are known", () => {
    const measured = new Map([
      [0, { seconds: 3, hasAudio: true }],
      [1, { seconds: 3, hasAudio: true }],
      [2, { seconds: 6, hasAudio: true }],
    ]);
    const timeline = buildTimeline(parts, measured);
    expect(timeline.starts).toEqual([0, 3.35, 5.85, 12.2]);
    expect(timeline.total).toBeCloseTo(16.2);
  });

  it("is empty for an episode with no parts", () => {
    expect(buildTimeline([], new Map())).toEqual({ starts: [], total: 0 });
  });
});
