"use client";

import { useRef, useState } from "react";
import { quietButton } from "@/lib/ui/styles";
import { PauseIcon, PlayIcon } from "../icons";

export function ListenBack({ url }: { url: string }) {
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
      <button type="button" className={quietButton} onClick={toggle}>
        {playing ? <PauseIcon /> : <PlayIcon />}
        {playing ? "Pause" : "Listen back"}
      </button>
      {broken ? (
        <p role="status" className="text-ink-soft">
          This phone cannot play it back. You can still send it.
        </p>
      ) : null}
    </>
  );
}
