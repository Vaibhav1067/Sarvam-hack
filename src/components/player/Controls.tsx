"use client";

import type { Segment } from "@/lib/contract";
import { readingSeconds } from "@/lib/player/timeline";
import type { Player } from "@/lib/player/types";
import type { VoiceColour } from "@/lib/ui/circles";
import { clock } from "@/lib/ui/format";
import { BackPartIcon, NextPartIcon, PauseIcon, PlayIcon } from "../icons";

const side = "flex min-h-16 min-w-20 cursor-pointer flex-col items-center justify-center text-base font-semibold";

type Props = { player: Player; segments: Segment[]; colours: Map<string, VoiceColour>; onPlay: () => void };

export function Controls({ player, segments, colours, onPlay }: Props) {
  const playing = player.state === "playing" || player.state === "loading";
  return (
    <div>
      <ShowMap segments={segments} colours={colours} index={player.index} />
      <p className="mt-1 flex justify-between text-base text-ink-soft tabular-nums">
        <span>
          <span className="sr-only">Played </span>
          {clock(player.positionMs)}
        </span>
        <span>
          <span className="sr-only">Whole show </span>
          {clock(player.durationMs)}
        </span>
      </p>
      <div className="-mt-2 flex items-center justify-center gap-6">
        <button type="button" className={side} onClick={player.previous}>
          <BackPartIcon className="size-8" />
          Back
        </button>
        <button
          type="button"
          onClick={playing ? player.pause : onPlay}
          className="flex size-22 cursor-pointer flex-col items-center justify-center rounded-full bg-ink font-display text-base font-bold text-white active:bg-ink-soft"
        >
          {playing ? <PauseIcon className="size-10" /> : <PlayIcon className="size-10" />}
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className={side} onClick={player.next}>
          <NextPartIcon className="size-8" />
          Forward
        </button>
      </div>
    </div>
  );
}

/** The whole show at a glance: whose real voice comes when, and how far we are. */
function ShowMap({ segments, colours, index }: Pick<Props, "segments" | "colours"> & { index: number }) {
  return (
    <div aria-hidden className="flex h-3 gap-0.5">
      {segments.map((segment, i) => {
        const real = segment.kind === "original_voice" && segment.memberId;
        const length = real && segment.endMs ? (segment.endMs - segment.startMs) / 1000 : readingSeconds(segment.text);
        return (
          <span
            key={segment.id}
            className={`rounded-full ${(real && colours.get(real)) || "bg-yours"} ${i > index ? "opacity-35" : ""}`}
            style={{ flexGrow: length }}
          />
        );
      })}
    </div>
  );
}
