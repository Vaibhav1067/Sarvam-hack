"use client";

import { useRef, useState } from "react";
import { PauseIcon, PlayIcon } from "../icons";
import { bigCircle, Stage, type CircleColour, type Listener } from "./Stage";

/** The person's circle, now the way to hear themselves. */
export function ListenBack({ url, colour, others }: { url: string; colour: CircleColour; others: Listener[] }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);

  function toggle() {
    const element = audio.current;
    if (!element) return;
    if (playing) element.pause();
    else {
      setBroken(false);
      element.play().catch(() => setBroken(true));
    }
  }

  return (
    <>
      <audio
        ref={audio}
        src={url}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <Stage others={others} colour={colour}>
        <button type="button" className={`${bigCircle} ${colour}`} onClick={toggle}>
          {playing ? <PauseIcon className="size-16" /> : <PlayIcon className="size-16" />}
          {playing ? "Pause" : "Listen back"}
        </button>
      </Stage>
      {broken ? (
        <p role="status" className="text-ink-soft">
          This phone cannot play it back. You can still send it.
        </p>
      ) : null}
    </>
  );
}
