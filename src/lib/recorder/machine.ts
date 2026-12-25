/** The recorder's state logic as pure functions, so it can be tested without a browser. */
import { MAX_NOTE_MS, MIN_NOTE_MS } from "../contract";
import type { RecorderError, RecorderState, Recording } from "./types";

export type Machine = {
  state: RecorderState;
  error: RecorderError | null;
  elapsedMs: number;
  recording: Recording | null;
};

export type MachineEvent =
  | { type: "ask" }
  | { type: "started" }
  | { type: "tick"; elapsedMs: number }
  | { type: "finished"; recording: Recording }
  | { type: "restored"; recording: Recording }
  | { type: "failed"; error: RecorderError }
  | { type: "reset" };

export const initialMachine: Machine = { state: "idle", error: null, elapsedMs: 0, recording: null };

export function isTooShort(durationMs: number): boolean {
  return durationMs < MIN_NOTE_MS;
}

export function remainingMs(machine: Machine): number {
  return Math.max(0, MAX_NOTE_MS - machine.elapsedMs);
}

const failed = (error: RecorderError): Machine => ({ ...initialMachine, state: "error", error });

const reviewing = (recording: Recording): Machine => ({
  state: "review",
  error: null,
  elapsedMs: recording.durationMs,
  recording,
});

export function recorderReducer(machine: Machine, event: MachineEvent): Machine {
  switch (event.type) {
    case "ask":
      return { ...initialMachine, state: "asking" };
    case "started":
      return { ...initialMachine, state: "recording" };
    case "tick":
      if (machine.state !== "recording") return machine;
      return { ...machine, elapsedMs: Math.min(event.elapsedMs, MAX_NOTE_MS) };
    case "finished":
      return isTooShort(event.recording.durationMs) ? failed("too_short") : reviewing(event.recording);
    case "restored":
      return reviewing(event.recording);
    case "failed":
      return failed(event.error);
    case "reset":
      return initialMachine;
  }
}

/** Turns whatever getUserMedia or MediaRecorder threw into something the screen can explain. */
export function toRecorderError(cause: unknown): RecorderError {
  const name = typeof cause === "object" && cause !== null && "name" in cause ? cause.name : undefined;
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "denied";
    case "NotFoundError":
    case "OverconstrainedError":
      return "no_microphone";
    case "NotSupportedError":
      return "unsupported";
    default:
      return "failed";
  }
}
