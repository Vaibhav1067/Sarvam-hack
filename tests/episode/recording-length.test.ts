import { describe, expect, it } from "vitest";
import { durationOf } from "../../scripts/offline/in-process";
import { toneWav } from "../../scripts/offline/tone";

/** The start of an MP4 movie header: version 0, then times, units per second and length. */
function m4a(unitsPerSecond: number, length: number) {
  const bytes = Buffer.alloc(40);
  bytes.write("ftypM4A ", 4);
  bytes.write("mvhd", 16);
  bytes.writeUInt32BE(unitsPerSecond, 32);
  bytes.writeUInt32BE(length, 36);
  return new Uint8Array(bytes);
}

describe("how long a local recording is", () => {
  it("is read from a WAV file", () => {
    expect(durationOf(new Uint8Array(toneWav(3, 200)), "wav")).toBe(3_000);
  });

  it("is read from an M4A file", () => {
    expect(durationOf(m4a(1_000, 21_500), "m4a")).toBe(21_500);
  });

  it("is not guessed for files that do not say", () => {
    expect(durationOf(new Uint8Array(20), "webm")).toBeNull();
    expect(durationOf(new Uint8Array(20), "m4a")).toBeNull();
  });
});
