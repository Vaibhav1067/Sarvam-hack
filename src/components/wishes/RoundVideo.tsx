"use client";

/** A video in a circle. One tap plays it with sound, the next one pauses it. */
import { useRef, useState } from "react";
import type { VoiceColour } from "@/lib/ui/circles";
import { PlayIcon } from "../icons";
import { RING } from "./colours";

type Props = {
  src: string;
  colour: VoiceColour;
  /** Such as "Asha's wish". */
  label: string;
  onError?: () => void;
};

export function RoundVideo({ src, colour, label, onError }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [isPlaying, setPlaying] = useState(false);

  function toggle() {
    if (isPlaying) video.current?.pause();
    else video.current?.play()?.catch(() => {});
  }

  /** Two wishes talking at once help nobody. */
  function pauseTheOthers() {
    document.querySelectorAll<HTMLVideoElement>("video[data-wish]").forEach((other) => {
      if (other !== video.current) other.pause();
    });
    setPlaying(true);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${isPlaying ? "Pause" : "Play"} ${label}`}
      className={`relative mx-auto block aspect-square w-full max-w-72 cursor-pointer overflow-hidden rounded-full border-8 bg-line ${RING[colour].border}`}
    >
      <video
        ref={video}
        data-wish
        // The fragment makes phones show the first frame before anything is played.
        src={src.startsWith("blob:") ? src : `${src}#t=0.1`}
        playsInline
        preload="metadata"
        onPlay={pauseTheOthers}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={onError}
        className="size-full object-cover"
      />
      {isPlaying ? null : (
        <span className="absolute inset-0 grid place-items-center">
          <span className="grid size-20 place-items-center rounded-full bg-white">
            <PlayIcon className="size-10" />
          </span>
        </span>
      )}
    </button>
  );
}
