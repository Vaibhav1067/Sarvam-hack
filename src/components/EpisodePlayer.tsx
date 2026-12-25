"use client";

/** Listening to one episode, and the call that follows it. The demo page uses this too. */
import { useEffect, useRef, useState } from "react";
import type { Episode, Language, Segment } from "@/lib/contract";
import { usePlayer } from "@/lib/player/usePlayer";
import { speakerOrListener } from "@/lib/ui/dial";
import { matchPosition } from "@/lib/ui/matchPosition";
import { textLink } from "@/lib/ui/styles";
import { Notice } from "./Notice";
import { Controls } from "./player/Controls";
import { FinalCall } from "./player/FinalCall";
import { Transcript } from "./player/Transcript";
import { RadioDial } from "./RadioDial";

type Props = {
  episode: Episode;
  languages: Language[];
  onLanguage: (language: Language) => void;
  refresh: () => Promise<Episode>;
  isDemo?: boolean;
};

const role: Record<Segment["kind"], string> = {
  host: "Your host",
  outro: "Your host",
  original_voice: "Real voice",
  translated_voice: "Translated voice",
};

export function EpisodePlayer({ episode, languages, onLanguage, refresh, isDemo = false }: Props) {
  const player = usePlayer({ episode, refresh });
  const { segment, state, index } = player;
  const [skipped, setSkipped] = useState(false);
  const [silent, setSilent] = useState(false);

  // Each language has its own list of parts, so find the same speaker again after a switch.
  const before = useRef({ language: episode.language, segments: episode.segments, index });
  useEffect(() => {
    const last = before.current;
    if (last.language !== episode.language) {
      player.jumpTo(matchPosition(last.segments, last.index, episode.segments));
    }
    before.current = { language: episode.language, segments: episode.segments, index };
  });

  function play() {
    setSilent(false);
    player.play().catch(() => setSilent(true));
  }

  if (state === "ended" || skipped) {
    return (
      <div className="on-cloth -mx-4 -mt-6 -mb-16 min-h-[calc(100dvh-4rem)] px-4 pt-6 pb-16">
        <FinalCall
          call={episode.call}
          episodeId={episode.id}
          isDemo={isDemo}
          onReplay={() => {
            setSkipped(false);
            player.jumpTo(0);
            play();
          }}
        />
      </div>
    );
  }

  const real = segment?.kind === "original_voice";

  return (
    <div className="-mt-3 space-y-3">
      {isDemo ? (
        <p className="text-center text-base text-balance text-fg-soft">
          An invented family, with voices made by AI. In your family, &ldquo;Real voice&rdquo; is the real recording.
        </p>
      ) : null}
      <h1 className="text-center text-2xl">{episode.title}</h1>

      <RadioDial
        label="Choose the language you listen in"
        stations={languages}
        selected={episode.language}
        needle={speakerOrListener(segment, episode.language, languages)}
        onSelect={(language) => language !== episode.language && onLanguage(language)}
      />

      {segment ? (
        <div className="flex min-h-10 items-center justify-between gap-3">
          <p className="font-display text-2xl font-bold">{segment.speakerName}</p>
          <p
            className={`flex shrink-0 items-center gap-2 rounded-full px-3 py-1 font-semibold ${
              real ? "border-2 border-eye text-eye" : "text-fg-soft"
            }`}
          >
            {real ? <span aria-hidden className="size-3 rounded-full bg-eye shadow-[0_0_10px_2px_var(--color-eye)]" /> : null}
            {role[segment.kind]}
          </p>
        </div>
      ) : null}

      {state === "interrupted" ? (
        <Notice title="Paused">A phone call or another app stopped the show. Tap play to carry on.</Notice>
      ) : null}
      {silent ? <Notice tone="problem">The sound did not start. Tap play once more.</Notice> : null}
      {player.isTextOnly && state === "playing" ? (
        <p role="status" className="text-fg-soft">
          This part has no sound, so read it here.
        </p>
      ) : null}

      <Transcript
        segments={episode.segments}
        index={index}
        onPick={(picked) => {
          player.jumpTo(picked);
          play();
        }}
      />

      <div className="on-teak sticky bottom-0 -mx-4 border-t-2 border-line px-4 pt-2 pb-3">
        <Controls player={player} onPlay={play} />
      </div>

      <p className="text-center">
        <button
          type="button"
          className={textLink}
          onClick={() => {
            player.pause();
            setSkipped(true);
          }}
        >
          Skip to who to call
        </button>
      </p>
    </div>
  );
}
