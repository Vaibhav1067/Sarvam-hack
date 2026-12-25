import type { Episode, Segment } from "../contract";

/** What the episode screen can rely on. Implemented by usePlayer in this folder. */

export type PlayerState =
  | "idle" // nothing has been tapped yet
  | "loading"
  | "playing"
  | "paused"
  | "interrupted" // the phone rang or another app took the speaker
  | "ended";

export type Player = {
  state: PlayerState;
  /** Position in episode.segments. */
  index: number;
  segment: Segment | null;
  /** True while a part without audio is shown as text only. */
  isTextOnly: boolean;
  /** Time played and estimated total for the whole episode. */
  positionMs: number;
  durationMs: number;
  /** Loudness from 0 to 1 right now. Read it in an animation frame, not in render. */
  getLevel: () => number;
  /** Call from a tap, because browsers block sound before one. Also resumes. */
  play: () => Promise<void>;
  pause: () => void;
  next: () => void;
  previous: () => void;
  jumpTo: (index: number) => void;
};

export type PlayerOptions = {
  episode: Episode;
  /** Fetches the episode again when an audio link has expired. */
  refresh: () => Promise<Episode>;
};
