import { describe, expect, it } from "vitest";
import { VOICES } from "@/components/HomeVoices";
import { LANGUAGES } from "@/lib/contract";

type Circle = (typeof VOICES)[number];
const touches = (a: Circle, b: Circle) => Math.hypot(a.x - b.x, a.y - b.y) < (a.size + b.size) / 2;

describe("the voices on the front page", () => {
  it("has a circle for every language but Marathi, which shares its letter with Hindi", () => {
    expect(VOICES.map((voice) => voice.language).sort()).toEqual(LANGUAGES.filter((l) => l !== "mr-IN").sort());
  });

  it("lets green touch only yellow, because other colours turn muddy over it", () => {
    for (const green of VOICES.filter((voice) => voice.colour === "bg-green")) {
      for (const other of VOICES.filter((voice) => voice !== green && touches(green, voice))) {
        expect(other.colour).toBe("bg-yours");
      }
    }
  });

  it("never lays a colour over itself, which would hide where one circle ends", () => {
    for (const a of VOICES) {
      for (const b of VOICES) if (a !== b && touches(a, b)) expect(a.colour).not.toBe(b.colour);
    }
  });
});
