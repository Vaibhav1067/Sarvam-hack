import { describe, expect, it } from "vitest";
import { readLevel } from "@/lib/recorder/level";

const analyser = (samples: number[]) => ({
  fftSize: samples.length,
  getByteTimeDomainData: (target: Uint8Array) => target.set(samples),
});

describe("readLevel", () => {
  it("is zero for silence, which byte audio data writes as 128", () => {
    expect(readLevel(analyser([128, 128, 128, 128]))).toBe(0);
  });

  it("rises with loudness and never passes one", () => {
    const soft = readLevel(analyser([138, 118, 138, 118]));
    const loud = readLevel(analyser([178, 78, 178, 78]));
    expect(soft).toBeGreaterThan(0);
    expect(loud).toBeGreaterThan(soft);
    expect(readLevel(analyser([255, 0, 255, 0]))).toBe(1);
  });
});
