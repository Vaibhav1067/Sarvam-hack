/** Runner's voice, made once with Sarvam Bulbul. It can be turned off, and it never talks over the tape. */
import { useCallback, useEffect, useRef, useSyncExternalStore } from "react";
import { Platform } from "react-native";
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from "expo-audio";
import { others } from "../lib/player";
import { LINES } from "./lines";

let on = true, player: AudioPlayer | null = null, turn = 0;
const watchers = new Set<() => void>();
/** Closes its mouth when the voice is cut off. */
let quiet: (() => void) | null = null;
export function hush() { turn++; quiet?.(); quiet = null; try { player?.pause(); } catch { /* it had already ended */ } }

others.hush = hush;

/** Says the line that belongs to `id`. `may` is false while the page itself makes a sound. */
export function useVoice(id: string | null, may: boolean, english: boolean, /** Told how many seconds its mouth has to move, and 0 when it is cut off. */ move: (secs: number) => void) {
  const speaks = useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), () => on, () => on), line = id ? LINES[id] : undefined, tell = useRef(move);
  useEffect(() => { tell.current = move; });
  useEffect(() => {
    if (!line || !speaks || !may || !english) return;
    const mine = ++turn;
    const timer = setTimeout(() => {
      // A browser keeps quiet until somebody has pressed something.
      if (mine !== turn || (typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive === false)) return;
      try {
        // A phone with its ring switch off would stay silent.
        if (!player && Platform.OS !== "web") void setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
        player ??= createAudioPlayer(null); player.replace(line.src); player.play(); } catch { return; }
      tell.current(line.secs);
      quiet = () => tell.current(0);
    }, 550);
    return () => { clearTimeout(timer); hush(); };
  }, [english, line, may, speaks]);
  return { has: Object.keys(LINES).length > 0 && english, on: speaks, toggle: useCallback(() => { on = !on; if (!on) hush(); watchers.forEach((one) => one()); }, []) };
}
