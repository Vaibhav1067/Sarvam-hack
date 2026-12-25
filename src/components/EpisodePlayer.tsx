"use client";

/** Listening to one episode, and the call that follows it. The demo page uses this too. */
import { useEffect, useRef, useState } from "react";
import type { Episode, Language, Segment } from "@/lib/contract";
import { usePlayer } from "@/lib/player/usePlayer";
import { voiceColours, type VoiceColour } from "@/lib/ui/circles";
import { matchPosition } from "@/lib/ui/matchPosition";
import { englishName } from "@/lib/ui/languages";
import { textLink } from "@/lib/ui/styles";
import { LanguagePicker } from "./LanguagePicker";
import { Notice } from "./Notice";
import { Controls } from "./player/Controls";
import { FinalCall } from "./player/FinalCall";
import { Transcript } from "./player/Transcript";
import { VoiceStage } from "./player/VoiceStage";

type Props = {
  episode: Episode;
  languages: Language[];
  onLanguage: (language: Language) => void;
  refresh: () => Promise<Episode>;
  isDemo?: boolean;
  /** The family's colours. A show without a family, as in the demo, colours by who is heard. */
  colours?: Map<string, VoiceColour>;
};

/** What is heard now, in words. */
function voiceLine(segment: Segment): string {
  const language = englishName(segment.audioLanguage);
  if (segment.kind === "original_voice") return `Real voice, in ${language}`;
  return segment.kind === "translated_voice" ? `Now in ${language}` : "Your host";
}

export function EpisodePlayer({ episode, languages, onLanguage, refresh, isDemo = false, colours }: Props) {
  const voices = colours ?? voiceColours(episode.segments);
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
      <FinalCall
        call={episode.call}
        colours={voices}
        episodeId={episode.id}
        isDemo={isDemo}
        onReplay={() => {
          setSkipped(false);
          player.jumpTo(0);
          play();
        }}
      />
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-[1.625rem]">{episode.title}</h1>
      <LanguagePicker
        label="Choose the language you listen in"
        languages={languages}
        selected={episode.language}
        onSelect={onLanguage}
      />
      <VoiceStage segments={episode.segments} colours={voices} index={index} listener={episode.language} />
      {segment ? (
        <p className="text-center">
          <span className="block font-display text-3xl leading-tight font-extrabold">{segment.speakerName}</span>
          <span className="text-ink-soft">{voiceLine(segment)}</span>
        </p>
      ) : null}

      {state === "interrupted" ? (
        <Notice title="Paused">A phone call or another app stopped the show. Tap play to carry on.</Notice>
      ) : null}
      {silent ? <Notice tone="problem">The sound did not start. Tap play once more.</Notice> : null}
      {player.isTextOnly && state === "playing" ? (
        <p role="status" className="text-ink-soft">
          This part has no sound, so read it here.
        </p>
      ) : null}

      <Transcript
        segments={episode.segments}
        colours={voices}
        index={index}
        onPick={(picked) => {
          player.jumpTo(picked);
          play();
        }}
      />

      <div className="sticky bottom-0 -mx-5 bg-white px-5 pt-1 pb-3">
        <Controls player={player} segments={episode.segments} colours={voices} onPlay={play} />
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
      {isDemo ? (
        <p className="text-center text-base text-balance text-ink-soft">
          An invented family, with voices made by AI. In your family, &ldquo;Real voice&rdquo; is the real recording.
        </p>
      ) : null}
    </div>
  );
}
