import { describe, expect, it } from "vitest";
import { matchPosition } from "@/lib/ui/matchPosition";
import { mockEpisode } from "@/lib/mocks";

const hindi = mockEpisode("hi-IN").episode.segments;
const tamil = mockEpisode("ta-IN").episode.segments;
const find = (segments: typeof hindi, speaker: string, kind: string) =>
  segments.findIndex((segment) => segment.speakerName === speaker && segment.kind === kind);

describe("keeping the same place after a language switch", () => {
  it("stays on the same speaker's real voice", () => {
    expect(matchPosition(tamil, find(tamil, "Meera", "original_voice"), hindi)).toBe(
      find(hindi, "Meera", "original_voice"),
    );
  });

  it("stays on the translation when both languages have one", () => {
    expect(matchPosition(tamil, find(tamil, "Meera", "translated_voice"), hindi)).toBe(
      find(hindi, "Meera", "translated_voice"),
    );
  });

  it("goes to the real voice when the new language is the speaker's own", () => {
    expect(matchPosition(tamil, find(tamil, "Asha", "translated_voice"), hindi)).toBe(
      find(hindi, "Asha", "original_voice"),
    );
  });

  it("counts the host's parts, which have no speaker", () => {
    const thirdHost = tamil.map((s, i) => (s.kind === "host" ? i : -1)).filter((i) => i >= 0)[2]!;
    const expected = hindi.map((s, i) => (s.kind === "host" ? i : -1)).filter((i) => i >= 0)[2]!;
    expect(matchPosition(tamil, thirdHost, hindi)).toBe(expected);
  });

  it("finds the goodbye", () => {
    expect(matchPosition(tamil, tamil.length - 1, hindi)).toBe(hindi.length - 1);
  });

  it("tells apart two notes by the same person", () => {
    const twice = [...tamil, ...tamil.filter((segment) => segment.speakerName === "Asha")];
    const second = twice.map((s) => s.speakerName).lastIndexOf("Asha");
    expect(matchPosition(twice, second, twice)).toBe(second);
  });

  it("stays roughly in place when the part is missing", () => {
    expect(matchPosition(tamil, tamil.length - 1, hindi.slice(0, 4))).toBe(3);
    expect(matchPosition(tamil, 3, [])).toBe(0);
  });
});
