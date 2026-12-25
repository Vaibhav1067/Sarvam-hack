"use client";

/**
 * Temporary stand-in so the screens can be built. It walks through the parts of an episode
 * on a timer and makes no sound. The real player replaces this file.
 */
import { useCallback, useEffect, useState } from "react";
import type { Segment } from "../contract";
import type { Player, PlayerOptions, PlayerState } from "./types";

const lengthOf = (segment: Segment) =>
  segment.endMs !== null ? segment.endMs - segment.startMs : 1200 + segment.text.length * 40;

export function usePlayer({ episode }: PlayerOptions): Player {
  const [state, setState] = useState<PlayerState>("idle");
  const [index, setIndex] = useState(0);
  const { segments } = episode;
  const at = Math.min(index, Math.max(segments.length - 1, 0));
  const segment = segments[at] ?? null;

  useEffect(() => {
    if (state !== "playing" || !segment) return;
    const timer = window.setTimeout(() => {
      if (at + 1 < segments.length) setIndex(at + 1);
      else setState("ended");
    }, lengthOf(segment));
    return () => window.clearTimeout(timer);
  }, [state, segment, at, segments.length]);

  const jumpTo = useCallback(
    (to: number) => {
      setIndex(Math.max(0, Math.min(to, segments.length - 1)));
      setState((now) => (now === "ended" ? "paused" : now));
    },
    [segments.length],
  );

  const play = useCallback(async () => {
    setState((now) => {
      if (now === "ended") setIndex(0);
      return "playing";
    });
  }, []);

  const sum = (parts: Segment[]) => parts.reduce((total, part) => total + lengthOf(part), 0);

  return {
    state,
    index: at,
    segment,
    isTextOnly: segment !== null && segment.audioUrl === null,
    positionMs: state === "ended" ? sum(segments) : sum(segments.slice(0, at)),
    durationMs: sum(segments),
    getLevel: () => (state === "playing" ? 0.5 + 0.4 * Math.sin(Date.now() / 110) : 0),
    play,
    pause: () => setState((now) => (now === "playing" ? "paused" : now)),
    next: () => (at + 1 < segments.length ? setIndex(at + 1) : setState("ended")),
    previous: () => jumpTo(at - 1),
    jumpTo,
  };
}
