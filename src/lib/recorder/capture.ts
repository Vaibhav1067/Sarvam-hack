/**
 * One recording from start to finish: the microphone, the MediaRecorder, the level meter
 * and the 28 second limit. Framework free; useRecorder turns its events into React state.
 */
import { MAX_NOTE_MS } from "../contract";
import { readLevel } from "./level";
import { pickMimeType } from "./mime";
import { isTooShort, toRecorderError } from "./machine";
import type { RecorderError, Recording } from "./types";

export type CaptureEvents = {
  onStarted: () => void;
  onTick: (elapsedMs: number) => void;
  onFinished: (recording: Omit<Recording, "url">) => void;
  onError: (error: RecorderError) => void;
};

export type Capture = {
  /** Resolves once recording has begun, or it is clear that it will not. */
  ready: Promise<void>;
  /** Finishes and keeps the recording. False if recording had not begun, so nothing is coming. */
  stop: () => boolean;
  /** Throws the recording away without any further events. */
  cancel: () => void;
  getLevel: () => number;
};

const CONSTRAINTS: MediaStreamConstraints = {
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
};
const TICK_MS = 100;

/**
 * The player asks iPhones for a "playback" audio session so the silent switch does not mute
 * the radio. Safari refuses the microphone in that mode, so it is handed back first.
 */
function allowRecording() {
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "auto";
}

export function startCapture(events: CaptureEvents): Capture {
  let cancelled = false;
  let stream: MediaStream | null = null;
  let context: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let recorder: MediaRecorder | null = null;
  let startedAt = 0;
  let stoppedAt: number | null = null;
  let ticker: ReturnType<typeof setInterval> | undefined;
  let limit: ReturnType<typeof setTimeout> | undefined;

  function release() {
    stream?.getTracks().forEach((track) => track.stop());
    analyser = null;
    if (context && context.state !== "closed") context.close().catch(() => {});
  }

  function clearTimers() {
    clearInterval(ticker);
    clearTimeout(limit);
  }

  /** Marks the moment recording ended, however it ended, and lets go of the microphone. */
  function halt() {
    if (stoppedAt !== null) return;
    stoppedAt = performance.now();
    clearTimers();
    if (recorder && recorder.state !== "inactive") recorder.stop();
    release();
  }

  function cancel() {
    cancelled = true;
    if (recorder) halt();
    else release();
  }

  function deliver(chunks: Blob[], mimeType: string, broke: boolean) {
    if (cancelled) return;
    const durationMs = Math.min(Math.round((stoppedAt ?? startedAt) - startedAt), MAX_NOTE_MS);
    const type = mimeType || chunks[0]?.type || "audio/mp4";
    const blob = new Blob(chunks, { type });
    // A quick tap may have no sound in it at all. That is "too short", not a fault.
    const usable = isTooShort(durationMs) ? !broke : blob.size > 0;
    if (usable) events.onFinished({ blob, mimeType: type, durationMs });
    else events.onError("failed");
  }

  async function run() {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      // Thrown rather than reported here, so no event fires before the caller has the handle.
      throw new DOMException("This browser cannot record.", "NotSupportedError");
    }
    allowRecording();
    try {
      context = new AudioContext();
      context.resume().catch(() => {});
    } catch {
      context = null; // The level meter is a nicety; recording works without it.
    }

    stream = await navigator.mediaDevices.getUserMedia(CONSTRAINTS);
    if (cancelled) return release();

    const chosen = pickMimeType((type) => MediaRecorder.isTypeSupported(type));
    const media = new MediaRecorder(stream, chosen ? { mimeType: chosen } : undefined);
    const chunks: Blob[] = [];
    media.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    let broke = false;
    media.onerror = () => {
      broke = true; // The browser still sends what it has, then "stop".
    };
    media.onstop = () => {
      halt();
      deliver(chunks, media.mimeType || chosen || "", broke);
    };
    // A phone call can take the microphone away. Keep what was said until then.
    stream.getAudioTracks().forEach((track) => track.addEventListener("ended", halt));

    if (context) {
      analyser = context.createAnalyser();
      context.createMediaStreamSource(stream).connect(analyser);
    }

    media.start();
    recorder = media;
    startedAt = performance.now();
    ticker = setInterval(() => events.onTick(performance.now() - startedAt), TICK_MS);
    limit = setTimeout(halt, MAX_NOTE_MS);
    events.onStarted();
  }

  const ready = run().catch((cause: unknown) => {
    release();
    if (!cancelled) events.onError(toRecorderError(cause));
  });

  function stop() {
    if (!recorder) {
      cancel();
      return false;
    }
    halt();
    return true;
  }

  return {
    ready,
    stop,
    cancel,
    getLevel: () => (analyser ? readLevel(analyser) : 0),
  };
}
