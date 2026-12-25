import { describe, expect, it } from "vitest";
import { readingSeconds } from "@/lib/player/timeline";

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
