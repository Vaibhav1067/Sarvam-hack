import { describe, expect, it } from "vitest";
import { detectAudio } from "@/lib/audio/detect";

const bytes = (...parts: (string | number[])[]) =>
  new Uint8Array(parts.flatMap((p) => (typeof p === "string" ? [...Buffer.from(p, "latin1")] : p)).concat(Array(16).fill(0)));

describe("detectAudio", () => {
  it.each([
    ["WebM from Android", bytes([0x1a, 0x45, 0xdf, 0xa3]), "audio/webm", "webm"],
    ["MP4 from iPhone", bytes([0, 0, 0, 28], "ftypiso5"), "audio/mp4", "m4a"],
    ["OGG", bytes("OggS"), "audio/ogg", "ogg"],
    ["WAV", bytes("RIFF", [1, 2, 3, 4], "WAVE"), "audio/wav", "wav"],
    ["MP3 with tags", bytes("ID3"), "audio/mpeg", "mp3"],
    ["MP3 without tags", bytes([0xff, 0xfb, 0x90]), "audio/mpeg", "mp3"],
  ])("recognises %s by its content", (_, data, contentType, extension) => {
    expect(detectAudio(data)).toEqual({ contentType, extension });
  });

  it("refuses anything else, whatever it is called", () => {
    expect(detectAudio(bytes("<html>"))).toBeNull();
    expect(detectAudio(new Uint8Array())).toBeNull();
  });
});
