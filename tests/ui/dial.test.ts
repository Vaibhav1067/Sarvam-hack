import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/lib/contract";
import { layoutStations, speakerOrListener, stationsFor } from "@/lib/ui/dial";

describe("where stations are printed on the glass", () => {
  it("puts a single station in the middle", () => {
    expect(layoutStations(["ta-IN"])).toEqual({ rows: 1, stations: [{ language: "ta-IN", x: 0.5, row: 0 }] });
  });

  it("keeps every station inside the glass, in order from left to right", () => {
    const { stations } = layoutStations([...LANGUAGES]);
    const xs = stations.map((station) => station.x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(0.1);
    expect(Math.max(...xs)).toBeLessThanOrEqual(0.9);
  });

  it("never puts neighbours in the same row once there are more than three", () => {
    const { rows, stations } = layoutStations([...LANGUAGES]);
    expect(rows).toBe(3);
    stations.slice(1).forEach((station, i) => expect(station.row).not.toBe(stations[i]!.row));
  });
});

describe("the family's stations", () => {
  it("lists each language once, in the order of the contract", () => {
    expect(stationsFor([{ language: "ta-IN" }, { language: "hi-IN" }, { language: "ta-IN" }])).toEqual([
      "hi-IN",
      "ta-IN",
    ]);
  });
});

describe("where the needle rests while an episode plays", () => {
  const stations = ["hi-IN", "ta-IN"] as const;

  it("glides to the speaker's language while their real voice plays", () => {
    expect(speakerOrListener({ kind: "original_voice", audioLanguage: "hi-IN" }, "ta-IN", [...stations])).toBe("hi-IN");
  });

  it("returns to the listener for the translation", () => {
    expect(speakerOrListener({ kind: "translated_voice", audioLanguage: "ta-IN" }, "ta-IN", [...stations])).toBe("ta-IN");
  });

  it("stays with the listener when the speaker's language is not on the glass", () => {
    expect(speakerOrListener({ kind: "original_voice", audioLanguage: "ml-IN" }, "ta-IN", [...stations])).toBe("ta-IN");
  });
});
