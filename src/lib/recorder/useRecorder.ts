"use client";

/**
 * Temporary stand-in so the screens can be built. It counts time and hands back an empty
 * recording. The real microphone code replaces this file.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_NOTE_MS, MIN_NOTE_MS } from "../contract";
import type { Recorder, RecorderError, RecorderState, Recording } from "./types";

export function useRecorder(): Recorder {
  const [state, setState] = useState<RecorderState>("idle");
  const [error, setError] = useState<RecorderError | null>(null);
  const [elapsedMs, setElapsed] = useState(0);
  const [recording, setRecording] = useState<Recording | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const startedAt = useRef(0);
  const level = useRef(false);

  const clear = useCallback(() => {
    window.clearInterval(timer.current);
    level.current = false;
  }, []);

  useEffect(() => clear, [clear]);

  const stop = useCallback(() => {
    if (!level.current) return;
    clear();
    const durationMs = Math.min(Date.now() - startedAt.current, MAX_NOTE_MS);
    if (durationMs < MIN_NOTE_MS) {
      setError("too_short");
      setState("error");
      return;
    }
    const blob = new Blob([], { type: "audio/webm" });
    setRecording({ blob, mimeType: blob.type, durationMs, url: URL.createObjectURL(blob) });
    setState("review");
  }, [clear]);

  const start = useCallback(async () => {
    clear();
    setError(null);
    setRecording(null);
    setElapsed(0);
    startedAt.current = Date.now();
    level.current = true;
    setState("recording");
    timer.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt.current;
      setElapsed(Math.min(elapsed, MAX_NOTE_MS));
      if (elapsed >= MAX_NOTE_MS) stop();
    }, 100);
  }, [clear, stop]);

  const discard = useCallback(() => {
    clear();
    setRecording(null);
    setError(null);
    setElapsed(0);
    setState("idle");
  }, [clear]);

  const restore = useCallback((kept: Omit<Recording, "url">) => {
    setRecording({ ...kept, url: URL.createObjectURL(kept.blob) });
    setError(null);
    setState("review");
  }, []);

  const getLevel = useCallback(
    () => (level.current ? 0.5 + 0.5 * Math.sin(Date.now() / 90) * Math.sin(Date.now() / 370) : 0),
    [],
  );

  return {
    state, error, elapsedMs, remainingMs: MAX_NOTE_MS - elapsedMs, recording,
    getLevel, start, stop, discard, restore,
  };
}
