/** Whose voice this is, and when it turns into the listener's language. */
import type { Language, Segment } from "@/lib/contract";
import { sceneOf, speakerAt, type Scene, type VoiceColour } from "@/lib/ui/circles";
import { isLanguage, LANGUAGE_INFO } from "@/lib/ui/languages";

type Place = { x: number; scale: number; letter: number };

/** Where each circle stands. x and letter are shares of a circle's width, from the middle. */
const PLACES: Record<Scene, { speaker: Place; yours: Place }> = {
  host: { speaker: { x: -0.9, scale: 0, letter: 0 }, yours: { x: 0, scale: 1, letter: 0 } },
  real: { speaker: { x: 0, scale: 1, letter: 0 }, yours: { x: 0.74, scale: 0.42, letter: 0 } },
  translated: { speaker: { x: -0.25, scale: 1, letter: -0.22 }, yours: { x: 0.25, scale: 1, letter: 0.23 } },
  same: { speaker: { x: 0, scale: 0.84, letter: 0 }, yours: { x: 0, scale: 1, letter: 0 } },
};

type Props = { segments: Segment[]; colours: Map<string, VoiceColour>; index: number; listener: Language };

export function VoiceStage({ segments, colours, index, listener }: Props) {
  const segment = segments[index];
  if (!segment) return null;
  const scene = sceneOf(segment, listener);
  const speaker = speakerAt(segments, index);
  const colour = (speaker && colours.get(speaker.memberId)) ?? "bg-pink";
  // A phone call leaves no voice to name a language by, so their initial stands in.
  const letter = isLanguage(speaker?.language)
    ? LANGUAGE_INFO[speaker.language].letter
    : [...(speaker?.name ?? "")][0]?.toUpperCase();
  const place = PLACES[scene];

  return (
    <div aria-hidden className="relative isolate -mx-5 h-(--d) [--d:min(62vw,25dvh,17rem)]">
      <Circle place={place.speaker} colour={colour} letter={letter} lang={speaker?.language ?? undefined} />
      <Circle
        place={place.yours}
        colour="bg-yours"
        letter={scene === "same" ? "" : LANGUAGE_INFO[listener].letter}
        lang={listener}
      />
    </div>
  );
}

function Circle({ place, colour, letter, lang }: { place: Place; colour: string; letter?: string; lang?: string }) {
  const glide = "transition-transform duration-700 ease-[cubic-bezier(0.3,1.25,0.5,1)]";
  return (
    <div
      className={`absolute left-[calc(50%-var(--d)/2)] grid size-(--d) place-items-center rounded-full mix-blend-multiply ${colour} ${glide}`}
      style={{ transform: `translateX(${place.x * 100}%) scale(${place.scale})` }}
    >
      <span
        lang={lang}
        className={`grid w-full place-items-center font-display text-[calc(var(--d)*0.36)] leading-none! font-bold ${glide}`}
        style={{ transform: `translateX(${place.letter * 100}%)` }}
      >
        {letter}
      </span>
    </div>
  );
}
