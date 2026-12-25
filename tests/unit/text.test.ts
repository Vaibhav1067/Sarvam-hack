import { describe, expect, it } from "vitest";
import { splitText } from "@/lib/sarvam/text";

describe("splitText", () => {
  it("leaves short text alone", () => {
    expect(splitText("Hello there.", 50)).toEqual(["Hello there."]);
  });

  it("returns nothing for blank text", () => {
    expect(splitText("  \n ", 50)).toEqual([]);
  });

  it("splits at the last sentence end that fits", () => {
    expect(splitText("One two. Three four! Five six?", 21)).toEqual(["One two. Three four!", "Five six?"]);
  });

  it("understands the Hindi full stop", () => {
    expect(splitText("आज बारिश हुई। हम घर पर थे।", 16)).toEqual(["आज बारिश हुई।", "हम घर पर थे।"]);
  });

  it("never cuts inside a word when a sentence is too long", () => {
    const text = "mango pickle needs salt oil chilli and a lot of patience";
    const parts = splitText(text, 20);
    expect(parts.every((p) => p.length <= 20)).toBe(true);
    expect(parts.join(" ")).toBe(text);
  });

  it("keeps every word in order", () => {
    const text = Array.from({ length: 300 }, (_, i) => `word${i}${i % 9 === 8 ? "." : ""}`).join(" ");
    const parts = splitText(text, 100);
    expect(parts.every((p) => p.length <= 100)).toBe(true);
    expect(parts.join(" ")).toBe(text);
  });
});
