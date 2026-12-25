/** What the recording screen can rely on. Implemented by useRecorder in this folder. */

export type RecorderState =
  | "idle"
  | "asking" // waiting for the person to allow the microphone
  | "recording"
  | "review" // finished, ready to listen back or send
  | "error";

export type RecorderError =
  | "denied" // the person or the browser blocked the microphone
  | "no_microphone"
  | "too_short"
  | "unsupported" // this browser cannot record
  | "failed";

export type Recording = {
  blob: Blob;
  mimeType: string;
  durationMs: number;
  /** An object URL for listening back. */
  url: string;
};

export type Recorder = {
  state: RecorderState;
  error: RecorderError | null;
  elapsedMs: number;
  remainingMs: number;
  recording: Recording | null;
  /** Loudness from 0 to 1 right now. Read it in an animation frame, not in render. */
  getLevel: () => number;
  /** Call from a tap. Stops by itself at MAX_NOTE_MS. */
  start: () => Promise<void>;
  stop: () => void;
  /** Throws the recording away and goes back to idle. */
  discard: () => void;
  /** Puts back a recording that was kept after a failed upload. */
  restore: (recording: Omit<Recording, "url">) => void;
};
