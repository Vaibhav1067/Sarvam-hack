"use client";

/** The camera from opening it to having a video. It is off whenever it is not needed. */
import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_WISH_MS, MIN_NOTE_MS } from "@/lib/contract";
import { BITS, CAMERA, CANNOT_RECORD, cameraProblem, canRecord, pickVideoType } from "./camera";

export type Take = { blob: Blob; url: string; durationMs: number };
export type CameraState = "off" | "opening" | "preview" | "recording" | "recorded";

const TICK_MS = 100;

export function useCamera() {
  const [state, setState] = useState<CameraState>("off");
  const [take, setTake] = useState<Take | null>(null);
  const [problem, setProblem] = useState("");
  const [elapsedMs, setElapsed] = useState(0);
  const stream = useRef<MediaStream | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const timers = useRef<number[]>([]);
  const stoppedAt = useRef(0);
  // Goes up whenever the person gives up, so that late answers from the browser are dropped.
  const round = useRef(0);

  const release = useCallback(() => {
    timers.current.forEach((timer) => window.clearTimeout(timer));
    timers.current = [];
    stream.current?.getTracks().forEach((track) => track.stop());
    stream.current = null;
  }, []);

  const stop = useCallback(() => {
    if (!recorder.current || recorder.current.state === "inactive") return;
    stoppedAt.current = performance.now();
    recorder.current.stop();
  }, []);

  /** Gives up on whatever the camera was doing and turns it off. */
  const drop = useCallback(() => {
    round.current++;
    stop();
    release();
  }, [release, stop]);

  const reset = useCallback(() => {
    drop();
    setTake(null);
    setProblem("");
    setState("off");
  }, [drop]);

  async function open() {
    reset();
    if (!canRecord()) return setProblem(CANNOT_RECORD);
    const mine = round.current;
    setState("opening");
    // iPhones keep the microphone from a page that last played the radio.
    const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "auto";
    try {
      const media = await navigator.mediaDevices.getUserMedia(CAMERA);
      if (mine !== round.current) return media.getTracks().forEach((track) => track.stop());
      stream.current = media;
      setState("preview");
    } catch (cause) {
      if (mine !== round.current) return;
      setState("off");
      setProblem(cameraProblem(cause));
    }
  }

  function record() {
    const media = stream.current;
    if (!media) return;
    const mine = round.current;
    const chunks: Blob[] = [];
    let startedAt = 0;
    try {
      const type = pickVideoType((t) => MediaRecorder.isTypeSupported(t));
      const next = new MediaRecorder(media, { ...BITS, mimeType: type });
      next.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      next.onstop = () => {
        // Already dropped, and the camera may have been opened again since.
        if (mine !== round.current) return;
        release();
        // A phone call can stop the recorder without going through stop().
        const end = stoppedAt.current || performance.now();
        const durationMs = Math.min(Math.round(end - startedAt), MAX_WISH_MS);
        const blob = new Blob(chunks, { type: next.mimeType || chunks[0]?.type || "video/mp4" });
        if (durationMs < MIN_NOTE_MS || blob.size === 0) {
          setState("off");
          return setProblem("That was very short. Please record for a few seconds.");
        }
        setTake({ blob, url: URL.createObjectURL(blob), durationMs });
        setState("recorded");
      };
      stoppedAt.current = 0;
      next.start();
      recorder.current = next;
    } catch {
      release();
      setState("off");
      return setProblem(CANNOT_RECORD);
    }
    startedAt = performance.now();
    setElapsed(0);
    timers.current = [
      window.setInterval(() => setElapsed(performance.now() - startedAt), TICK_MS),
      window.setTimeout(stop, MAX_WISH_MS),
    ];
    setState("recording");
  }

  // The camera never stays on behind another page or another app.
  useEffect(() => {
    const hidden = () => {
      if (!document.hidden) return;
      if (recorder.current?.state === "recording") stop();
      else if (stream.current) reset();
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      drop();
    };
  }, [drop, reset, stop]);

  useEffect(() => () => {
    if (take) URL.revokeObjectURL(take.url);
  }, [take]);

  /** Shows the live picture in a video element. */
  const show = useCallback((video: HTMLVideoElement | null) => {
    if (video) video.srcObject = stream.current;
  }, []);

  return { state, take, problem, elapsedMs, open, record, stop, reset, show };
}
