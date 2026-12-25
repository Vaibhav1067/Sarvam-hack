"use client";

/** One voice note that an answer came from, with its recording. */
import { useRef, useState } from "react";
import { quietButton } from "@/lib/ui/styles";
import { PauseIcon, PlayIcon } from "./icons";

type Props = {
  speaker: string;
  when: string;
  text: string;
  audioUrl: string | null;
  lang?: string;
  /** The speaker's circle, when they are still in the family. */
  circle?: React.ReactNode;
};

export function SourceNote({ speaker, when, text, audioUrl, lang, circle }: Props) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [broken, setBroken] = useState(false);

  return (
    <li className="flex gap-3">
      {circle}
      <div className="min-w-0 flex-1">
        <p className="font-display text-xl leading-tight font-bold">{speaker}</p>
        <p className="text-[1.0625rem] text-ink-soft">{when}</p>
        <p lang={lang} className="mt-1">
          {text}
        </p>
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
      </div>
    </li>
  );
}
