"use client";

import type { Player } from "@/lib/player/types";
import { clock } from "@/lib/ui/format";
import { BackPartIcon, NextPartIcon, PauseIcon, PlayIcon } from "../icons";

const side =
  "flex min-h-16 min-w-20 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-line text-base font-semibold";

export function Controls({ player, onPlay }: { player: Player; onPlay: () => void }) {
  const playing = player.state === "playing" || player.state === "loading";
  const share = player.durationMs > 0 ? Math.min(1, player.positionMs / player.durationMs) : 0;
  return (
    <div>
      <div aria-hidden className="h-2 overflow-hidden rounded-full bg-teak-raised">
        <div className="h-full origin-left bg-glass" style={{ transform: `scaleX(${share})` }} />
      </div>
      <p className="mt-1 flex justify-between text-base text-fg-soft tabular-nums">
        <span>
          <span className="sr-only">Played </span>
          {clock(player.positionMs)}
        </span>
        <span>
          <span className="sr-only">Whole show </span>
          {clock(player.durationMs)}
        </span>
      </p>
      <div className="mt-1 flex items-center justify-center gap-5">
        <button type="button" className={side} onClick={player.previous}>
          <BackPartIcon />
          Back
        </button>
        <button
          type="button"
          onClick={playing ? player.pause : onPlay}
          className="flex size-24 cursor-pointer flex-col items-center justify-center rounded-full border-4 border-glass bg-brass font-display text-lg font-bold text-ink shadow-[0_6px_0_#1a0e06] active:translate-y-1 active:shadow-[0_2px_0_#1a0e06]"
        >
          {playing ? <PauseIcon className="size-10" /> : <PlayIcon className="size-10" />}
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className={side} onClick={player.next}>
          <NextPartIcon />
          Forward
        </button>
      </div>
    </div>
  );
}
