"use client";

import { useCallback, useLayoutEffect, useReducer, useRef } from "react";
import { startCapture, type Capture } from "./capture";
import { initialMachine, isTooShort, recorderReducer, remainingMs } from "./machine";
import type { Recorder, Recording } from "./types";

/** Records one voice note at a time. The microphone is only held while recording. */
export function useRecorder(): Recorder {
  const [machine, dispatch] = useReducer(recorderReducer, initialMachine);
  const captureRef = useRef<Capture | null>(null);
  const urlRef = useRef<string | null>(null);
  const mountedRef = useRef(false);

  /** Cancels any recording in progress and frees the listen-back URL. */
  const drop = useCallback(() => {
    captureRef.current?.cancel();
    captureRef.current = null;
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  }, []);

  useLayoutEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      drop();
      dispatch({ type: "reset" });
    };
  }, [drop]);

  const withUrl = useCallback((recording: Omit<Recording, "url">): Recording => {
    urlRef.current = URL.createObjectURL(recording.blob);
    return { ...recording, url: urlRef.current };
  }, []);

  const start = useCallback(() => {
    if (!mountedRef.current) return Promise.resolve();
    // The ref, unlike state, is already set when a second tap arrives.
    if (captureRef.current) return captureRef.current.ready;
    drop();
    dispatch({ type: "ask" });
    captureRef.current = startCapture({
      onStarted: () => dispatch({ type: "started" }),
      onTick: (elapsedMs) => dispatch({ type: "tick", elapsedMs }),
      onFinished: (recording) => {
        captureRef.current = null;
        if (isTooShort(recording.durationMs)) dispatch({ type: "failed", error: "too_short" });
        else dispatch({ type: "finished", recording: withUrl(recording) });
      },
      onError: (error) => {
        captureRef.current = null;
        dispatch({ type: "failed", error });
      },
    });
    return captureRef.current.ready;
  }, [drop, withUrl]);

  const stop = useCallback(() => {
    if (captureRef.current && !captureRef.current.stop()) {
      captureRef.current = null;
      dispatch({ type: "reset" });
    }
  }, []);

  const discard = useCallback(() => {
    drop();
    dispatch({ type: "reset" });
  }, [drop]);

  const restore = useCallback(
    (recording: Omit<Recording, "url">) => {
      if (!mountedRef.current) return;
      drop();
      dispatch({ type: "restored", recording: withUrl(recording) });
    },
    [drop, withUrl],
  );

  const getLevel = useCallback(() => captureRef.current?.getLevel() ?? 0, []);

  return {
    state: machine.state,
    error: machine.error,
    elapsedMs: machine.elapsedMs,
    remainingMs: remainingMs(machine),
    recording: machine.recording,
    getLevel,
    start,
    stop,
    discard,
    restore,
  };
}
