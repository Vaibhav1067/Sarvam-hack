"use client";

/** One voice note that an answer came from, with its recording. */
import { useRef, useState } from "react";
import { quietButton } from "@/lib/ui/styles";
import { PauseIcon, PlayIcon } from "./icons";

type Props = { speaker: string; when: string; text: string; audioUrl: string | null; lang?: string };

export function SourceNote({ speaker, when, text, audioUrl, lang }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);

  return (
    <li className="border-t-2 border-line py-3">
      <p className="font-display text-xl font-bold">
        {speaker}
        <span className="ml-3 font-sans text-base font-normal text-ink-soft">{when}</span>
      </p>
      <p lang={lang}>{text}</p>
      {audioUrl ? (
        <>
          <audio
            ref={audio}
            src={audioUrl}
            preload="none"
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
          />
          <button
            type="button"
            className={`${quietButton} mt-2`}
            onClick={() => {
              setBroken(false);
              if (playing) audio.current?.pause();
              else audio.current?.play().catch(() => setBroken(true));
            }}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
            {playing ? "Pause" : `Hear ${speaker}`}
          </button>
          {broken ? (
            <p role="status" className="mt-1 text-problem">
              The recording did not play. Ask your question again to get a fresh link.
            </p>
          ) : null}
        </>
      ) : null}
    </li>
  );
}
