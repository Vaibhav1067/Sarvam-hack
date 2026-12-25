import { describe, expect, it } from "vitest";
import { mockEpisode } from "@/lib/mocks";
import { memberColours, sceneOf, speakerAt, voiceColours } from "@/lib/ui/circles";

// Host, then Asha (Hindi), Kavin (Tamil) and Meera (English), each introduced by the host.
const { segments } = mockEpisode("ta-IN").episode;
const at = (kind: string, name: string) => segments.findIndex((s) => s.kind === kind && s.speakerName === name);

describe("the colour of a voice", () => {
  const colours = voiceColours(segments);

  it("is different for each person and never the listener's yellow", () => {
    expect(colours.size).toBe(3);
    expect(new Set(colours.values()).size).toBe(3);
    expect([...colours.values()]).not.toContain("bg-yours");
  });

  it("stays the same in every listener's language", () => {
    expect(voiceColours(mockEpisode("hi-IN").episode.segments)).toEqual(colours);
  });

  it("starts again when there are more people than colours", () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ ...segments[at("original_voice", "Asha")]!, memberId: `m${i}` }));
    expect(voiceColours(many).size).toBe(6);
  });
});

describe("the two circles", () => {
  const scene = (index: number) => sceneOf(segments[index]!, "ta-IN");

  it("shows only the listener's circle while the host speaks", () => {
    expect(scene(0)).toBe("host");
    expect(scene(segments.length - 1)).toBe("host");
  });

  it("gives the stage to a real voice, then lays the listener's language over it", () => {
    expect(scene(at("original_voice", "Asha"))).toBe("real");
    expect(scene(at("translated_voice", "Asha"))).toBe("translated");
  });

  it("puts both together when the speaker already speaks the listener's language", () => {
    expect(scene(at("original_voice", "Kavin"))).toBe("same");
  });
});

describe("the speaker's circle", () => {
  it("keeps the speaker's own language during the translation", () => {
    expect(speakerAt(segments, at("translated_voice", "Asha"))).toMatchObject({ name: "Asha", language: "hi-IN" });
  });

  it("keeps the last speaker while the host talks, so the circle can shrink away", () => {
    expect(speakerAt(segments, at("original_voice", "Kavin") - 1)).toMatchObject({ name: "Asha" });
  });

  it("is empty before anyone has spoken", () => {
    expect(speakerAt(segments, 0)).toBeNull();
  });

  it("has no language when only a translation exists, as after a phone call", () => {
    const only = segments.filter((s) => s.kind !== "original_voice");
    const index = only.findIndex((s) => s.kind === "translated_voice");
    expect(speakerAt(only, index)).toMatchObject({ name: "Asha", language: null });
  });
});

describe("a person's colour", () => {
  it("goes by the order people joined, whoever speaks first in a show", () => {
    const colours = memberColours([{ id: "asha" }, { id: "kavin" }, { id: "meera" }]);
    expect([...colours.values()]).toEqual(["bg-pink", "bg-orange", "bg-orchid"]);
    expect(memberColours([{ id: "asha" }, { id: "kavin" }]).get("kavin")).toBe("bg-orange");
  });

  it("is never yellow, which belongs to the listener", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: String(i) }));
    expect([...memberColours(many).values()]).not.toContain("bg-yours");
  });
});
