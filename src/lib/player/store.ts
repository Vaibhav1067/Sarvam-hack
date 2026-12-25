/**
 * Holds the engine for one screen and hands its snapshots to React. The engine is made
 * when the screen appears and disposed when it goes, while this store stays put, so the
 * functions a screen holds keep working through React's strict mode remounts.
 */
import type { Episode } from "../contract";
import { EpisodeEngine, type EngineOptions } from "./engine";
import type { Player } from "./types";

const browser: Pick<EngineOptions, "createContext" | "fetch"> = {
  createContext: () => new AudioContext(),
  fetch: (url) => fetch(url),
};

export function createPlayerStore(initial: Episode) {
  let engine: EpisodeEngine | null = null;
  const listeners = new Set<() => void>();
  // Making an engine touches nothing in the browser, so it also serves the server render.
  const idle = new EpisodeEngine({ ...browser, episode: initial, refresh: async () => initial }).getSnapshot();
  let snapshot = idle;

  function publish() {
    if (!engine) return;
    snapshot = engine.getSnapshot();
    listeners.forEach((listener) => listener());
  }

  const controls: Pick<Player, "getLevel" | "play" | "pause" | "next" | "previous" | "jumpTo"> = {
    getLevel: () => engine?.getLevel() ?? 0,
    play: () => engine?.play() ?? Promise.resolve(),
    pause: () => engine?.pause(),
    next: () => engine?.next(),
    previous: () => engine?.previous(),
    jumpTo: (index) => engine?.jumpTo(index),
  };

  return {
    controls,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => idle,
    /** Returns the function that disposes the engine again. */
    attach(episode: Episode, refresh: () => Promise<Episode>) {
      const made = new EpisodeEngine({ ...browser, episode, refresh });
      engine = made;
      made.subscribe(publish);
      publish();
      return () => {
        made.dispose();
        engine = null;
      };
    },
    setEpisode: (episode: Episode) => engine?.setEpisode(episode),
  };
}
