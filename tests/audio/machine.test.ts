import { describe, expect, it } from "vitest";
import { MAX_NOTE_MS, MIN_NOTE_MS } from "@/lib/contract";
import { initialMachine, recorderReducer, remainingMs, toRecorderError, type MachineEvent } from "@/lib/recorder/machine";
import type { Recording } from "@/lib/recorder/types";

const recording = (durationMs: number): Recording => ({
  blob: new Blob(["voice"]),
  mimeType: "audio/mp4",
  durationMs,
  url: "blob:voice",
});

const run = (...events: MachineEvent[]) => events.reduce(recorderReducer, initialMachine);

describe("recorder state machine", () => {
  it("starts idle with nothing recorded", () => {
    expect(initialMachine).toEqual({ state: "idle", error: null, elapsedMs: 0, recording: null });
    expect(remainingMs(initialMachine)).toBe(MAX_NOTE_MS);
  });

  it("goes from asking to recording to review", () => {
    expect(run({ type: "ask" }).state).toBe("asking");
    expect(run({ type: "ask" }, { type: "started" }).state).toBe("recording");
    const done = run({ type: "ask" }, { type: "started" }, { type: "finished", recording: recording(4_000) });
    expect(done).toMatchObject({ state: "review", elapsedMs: 4_000, error: null });
    expect(done.recording?.durationMs).toBe(4_000);
  });

  it("counts the time while recording and never past the limit", () => {
    const at = run({ type: "ask" }, { type: "started" }, { type: "tick", elapsedMs: 3_000 });
    expect(at.elapsedMs).toBe(3_000);
    expect(remainingMs(at)).toBe(MAX_NOTE_MS - 3_000);
    const late = recorderReducer(at, { type: "tick", elapsedMs: MAX_NOTE_MS + 800 });
    expect(late.elapsedMs).toBe(MAX_NOTE_MS);
    expect(remainingMs(late)).toBe(0);
  });

  it("ignores a tick when not recording", () => {
    expect(run({ type: "tick", elapsedMs: 3_000 })).toBe(initialMachine);
  });

  it("calls a very short recording an accidental tap", () => {
    const short = run({ type: "ask" }, { type: "started" }, { type: "finished", recording: recording(MIN_NOTE_MS - 1) });
    expect(short).toEqual({ state: "error", error: "too_short", elapsedMs: 0, recording: null });
    const enough = run({ type: "ask" }, { type: "started" }, { type: "finished", recording: recording(MIN_NOTE_MS) });
    expect(enough.state).toBe("review");
  });

  it("forgets the old recording and error when asking again", () => {
    const review = run({ type: "ask" }, { type: "started" }, { type: "finished", recording: recording(4_000) });
    expect(recorderReducer(review, { type: "ask" })).toEqual({ ...initialMachine, state: "asking" });
    const failed = run({ type: "ask" }, { type: "failed", error: "denied" });
    expect(failed).toEqual({ state: "error", error: "denied", elapsedMs: 0, recording: null });
    expect(recorderReducer(failed, { type: "ask" }).error).toBeNull();
  });

  it("goes back to idle on reset", () => {
    const review = run({ type: "ask" }, { type: "started" }, { type: "finished", recording: recording(4_000) });
    expect(recorderReducer(review, { type: "reset" })).toBe(initialMachine);
  });

  it("shows a restored recording for review", () => {
    const restored = run({ type: "restored", recording: recording(5_000) });
    expect(restored).toMatchObject({ state: "review", elapsedMs: 5_000, error: null });
  });
});

describe("toRecorderError", () => {
  const named = (name: string) => Object.assign(new Error("boom"), { name });

  it.each([
    ["NotAllowedError", "denied"],
    ["SecurityError", "denied"],
    ["NotFoundError", "no_microphone"],
    ["OverconstrainedError", "no_microphone"],
    ["NotSupportedError", "unsupported"],
    ["NotReadableError", "failed"],
    ["AbortError", "failed"],
  ])("reads %s as %s", (name, expected) => {
    expect(toRecorderError(named(name))).toBe(expected);
  });

  it("copes with things that are not errors", () => {
    expect(toRecorderError(undefined)).toBe("failed");
    expect(toRecorderError("nope")).toBe("failed");
  });
});
