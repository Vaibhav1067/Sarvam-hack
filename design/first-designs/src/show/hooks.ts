/** Stand-ins for the player, the recorder and the call. No sound, no microphone, no network. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing } from "react-native";
import type { Segment } from "./family";

const TICK = 100;

export function useShow(segments: Segment[], startIndex: number, onEnd: () => void) {
  const starts = useMemo(() => segments.map((_, i) => segments.slice(0, i).reduce((sum, s) => sum + s.secs, 0)), [segments]);
  const total = segments.reduce((sum, s) => sum + s.secs, 0);

  // Opens a little way into a voice, so the screen shows the words lighting up.
  const [at, setAt] = useState(() => starts[startIndex]! + (startIndex ? segments[startIndex]!.secs * 0.55 : 0));
  const [playing, setPlaying] = useState(false);
  const latest = useRef({ at, onEnd });
  useEffect(() => {
    latest.current = { at, onEnd };
  });

  /** Rewinds, so the next play starts from the beginning. */
  const finish = useCallback(() => {
    setPlaying(false);
    setAt(0);
    latest.current.onEnd();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      const now = latest.current.at + TICK / 1000;
      if (now >= total) finish();
      else setAt(now);
    }, TICK);
    return () => clearInterval(timer);
  }, [playing, total, finish]);

  let index = 0;
  while (index < segments.length - 1 && starts[index + 1]! <= at + 0.001) index++;
  const segment = segments[index]!;

  const jump = useCallback(
    (to: number, play = true) => {
      setAt(starts[Math.max(0, Math.min(segments.length - 1, to))]!);
      if (play) setPlaying(true);
    },
    [starts, segments.length],
  );

  return {
    segments,
    index,
    segment,
    at,
    total,
    /** How much of this piece has been said, from 0 to 1. */
    into: Math.min(1, (at - starts[index]!) / segment.secs),
    done: at / total,
    playing,
    toggle: () => setPlaying((now) => !now),
    pause: () => setPlaying(false),
    jump,
    seek: setAt,
    next: () => (index === segments.length - 1 ? finish() : jump(index + 1, playing)),
    prev: () => jump(at - starts[index]! > 2 ? index : index - 1, playing),
  };
}
export type Show = ReturnType<typeof useShow>;

export const LONGEST = 28;
export type Recording = "idle" | "recording" | "review" | "sent";

/** "held" is a recording drawn part way through, for a still picture. Its clock does not run. */
export function useRecorder(held: boolean, onSent: () => void) {
  const [state, setState] = useState<Recording>(held ? "recording" : "idle");
  const [left, setLeft] = useState(held ? 19 : LONGEST);
  const [level, setLevel] = useState(held ? 0.62 : 0);
  const [running, setRunning] = useState(false);

  const stop = useCallback(() => {
    setRunning(false);
    setLevel(0);
    setState("review");
  }, []);

  useEffect(() => {
    if (!running) return;
    let spent = 0;
    const timer = setInterval(() => {
      spent += 0.12;
      setLevel(Math.abs(Math.sin(spent * 2.1) * 0.6 + Math.sin(spent * 5.3) * 0.4));
      setLeft(Math.max(0, LONGEST - spent));
      if (spent >= LONGEST) stop();
    }, 120);
    return () => clearInterval(timer);
  }, [running, stop]);

  const start = () => {
    setLeft(LONGEST);
    setState("recording");
    setRunning(true);
  };
  const send = () => {
    setState("sent");
    onSent();
  };
  return { state, left: Math.ceil(left), used: 1 - left / LONGEST, said: Math.max(1, Math.round(LONGEST - left)), level, start, stop, send };
}
export type Recorder = ReturnType<typeof useRecorder>;

export type Talk = "ask" | "called" | "yes" | "later";
export function useTalk() {
  const [talk, setTalk] = useState<Talk>("ask");
  return { talk, call: () => setTalk("called"), yes: () => setTalk("yes"), later: () => setTalk("later") };
}

export function useStill() {
  const [still, setStill] = useState(false);
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => live && setStill(on), () => {});
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setStill);
    return () => {
      live = false;
      sub?.remove();
    };
  }, []);
  return still;
}

/** Glides to a number whenever it changes. */
export function useGlide(to: number, ms = 550) {
  const still = useStill();
  const [value] = useState(() => new Animated.Value(to));
  useEffect(() => {
    const move = Animated.timing(value, {
      toValue: to,
      duration: still ? 0 : ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    move.start();
    return () => move.stop();
  }, [to, ms, still, value]);
  return value;
}

/** Turns for as long as "on" is true, and rests where it is when it stops. */
export function useSpin(on: boolean, ms = 3200) {
  const still = useStill();
  const [value] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!on || still) return;
    const turn = Animated.loop(
      Animated.timing(value, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: false }),
    );
    turn.start();
    return () => turn.stop();
  }, [on, ms, still, value]);
  return value.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] });
}
