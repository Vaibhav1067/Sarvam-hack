"use client";

import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPlayerStore } from "./store";
import type { Player, PlayerOptions } from "./types";

/** Plays an episode. Nothing makes a sound until play() is called from a tap. */
export function usePlayer(options: PlayerOptions): Player {
  const [store] = useState(() => createPlayerStore(options.episode));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);

  // Layout effects run before every ordinary effect, so a screen that calls jumpTo from an
  // effect after changing the episode reaches the new one.
  const latest = useRef(options);
  useLayoutEffect(() => {
    latest.current = options;
  });
  useLayoutEffect(() => store.attach(latest.current.episode, () => latest.current.refresh()), [store]);
  useLayoutEffect(() => store.setEpisode(options.episode), [store, options.episode]);

  return { ...snapshot, ...store.controls };
}
