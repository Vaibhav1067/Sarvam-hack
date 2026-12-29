/** Records one voice note of at most 30 seconds, which is also the most Sarvam listens to at a time. */
import { silence } from "./player";
import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from "expo-audio";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { readRecording } from "./clip";

export const LONGEST = 30;
/** Stopping takes a moment, and a file even slightly over 30 seconds is refused. So it stops just before. */
const CUT = LONGEST - 0.5;
export type Take = { bytes: Uint8Array; type: string; secs: number };

export function useNote() {
  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, numberOfChannels: 1, bitRate: 64000, isMeteringEnabled: true });
  const [state, setState] = useState<"idle" | "on" | "done">("idle");
  const [secs, setSecs] = useState(0);
  const [take, setTake] = useState<Take | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  /** Loudness from 0 to 1, for the mic. */
  const level = useSharedValue(0);
  const began = useRef(0), busy = useRef(false), recording = useRef(false), away = useRef(false);

  /** Whoever leaves the page has stopped talking to us. The microphone goes off, and what it heard is dropped. */
  const drop = useCallback(() => {
    away.current = true;
    if (!recording.current) return;
    recording.current = false;
    level.value = 0;
    try { void recorder.stop().catch(() => {}); } catch { /* it was already closed */ }
    void setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true }).catch(() => {});
    setSecs(0);
    setState("idle");
  }, [level, recorder]);
  useFocusEffect(useCallback(() => { away.current = false; return drop; }, [drop]));
  // This comes before the recorder itself is let go, which would leave the microphone open in a browser.
  useLayoutEffect(() => { away.current = false; return drop; }, [drop]);

  const stop = useCallback(async () => {
    if (busy.current || !recording.current) return;
    busy.current = true;
    recording.current = false;
    level.value = withTiming(0, { duration: 250 });
    const long = Math.min(LONGEST, (Date.now() - began.current) / 1000);
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
      if (long < 1 || !recorder.uri) throw new Error("That was too short. Hold on for a second or two.");
      setTake({ ...(await readRecording(recorder.uri)), secs: long });
      setSecs(long);
      setState("done");
    } catch (error) {
      setProblem(error instanceof Error && error.message.startsWith("That was") ? error.message : "The recording did not work. Please try again.");
      setSecs(0);
      setState("idle");
    } finally { busy.current = false; }
  }, [level, recorder]);

  const start = useCallback(async () => {
    if (busy.current || recording.current) return;
    busy.current = true;
    silence();
    setProblem(null);
    setTake(null);
    setSecs(0);
    try {
      const { granted } = await AudioModule.requestRecordingPermissionsAsync();
      if (!granted) throw new Error("mic");
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      // They left while the phone was still asking, or while the microphone was opening.
      if (away.current) { await recorder.stop().catch(() => {}); return; }
      recorder.record();
      began.current = Date.now();
      recording.current = true;
      setState("on");
    } catch {
      setProblem("Ghar FM can't use the microphone. Allow it in your settings, then try again.");
      setState("idle");
    } finally { busy.current = false; }
  }, [recorder]);

  useEffect(() => {
    if (state !== "on") return;
    const timer = setInterval(() => {
      const gone = (Date.now() - began.current) / 1000;
      setSecs(Math.min(LONGEST, gone));
      const heard = recorder.getStatus().metering;
      // Normal speech close to a phone sits between about -45 and -8 decibels.
      if (heard !== undefined) level.value = withTiming(Math.max(0, Math.min(1, (heard + 48) / 40)), { duration: 110 });
      if (gone >= CUT) void stop();
    }, 100);
    return () => clearInterval(timer);
  }, [state, recorder, level, stop]);

  return { state, secs, take, level, problem, start, stop };
}
