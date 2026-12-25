import { describe, expect, it } from "vitest";
import { JINGLE_SECONDS, playJingle } from "@/lib/player/jingle";
import { asAudioContext, FakeAudioContext, FakeGain } from "./fakes/audioContext";

function play(at = 10) {
  const context = new FakeAudioContext();
  const output = context.createGain();
  const jingle = playJingle(asAudioContext(context), output as unknown as AudioNode, at);
  return { context, output, jingle };
}

describe("playJingle", () => {
  it("is over in under three seconds", () => {
    const { context } = play(10);
    expect(JINGLE_SECONDS).toBeLessThan(3);
    for (const oscillator of context.oscillators) {
      expect(oscillator.startedAt).toBeGreaterThanOrEqual(10);
      expect(oscillator.stoppedAt).toBeLessThanOrEqual(10 + JINGLE_SECONDS);
    }
  });

  it("tunes in first and then plays a short motif", () => {
    const { context } = play(0);
    const startTimes = [...new Set(context.oscillators.map((oscillator) => oscillator.startedAt!))];
    // The first second is the radio finding the station. Then the notes, one after another.
    expect(startTimes[0]).toBe(0);
    const notes = startTimes.filter((time) => time >= 1);
    expect(notes.length).toBeGreaterThanOrEqual(3);
    expect(notes.length).toBeLessThanOrEqual(4);
  });

  it("uses no samples and stays well below the voices", () => {
    const { context, output } = play();
    expect(context.sources).toEqual([]);
    const intoOutput = context.gains.filter((gain: FakeGain) => gain.outputs.includes(output));
    expect(intoOutput).toHaveLength(1);
    expect(intoOutput[0]!.gain.value).toBeLessThanOrEqual(0.3);
  });

  it("can be cut off when the listener skips ahead", () => {
    const { context, output, jingle } = play(0);
    context.currentTime = 0.4;
    jingle.stop();
    expect(context.oscillators.every((oscillator) => oscillator.stoppedAt === 0.4)).toBe(true);
    expect(context.gains.filter((gain) => gain.outputs.includes(output))).toEqual([]);
  });
});
