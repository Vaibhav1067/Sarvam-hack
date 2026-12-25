"use client";

/** The radio on the front page. Tap a station and it says hello in that language. */
import { useState } from "react";
import { LANGUAGES, type Language } from "@/lib/contract";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { RadioDial } from "./RadioDial";

export function HomeRadio() {
  const [station, setStation] = useState<Language>("hi-IN");
  return (
    <div className="md:rounded-t-[5rem] md:rounded-b-2xl md:border-2 md:border-line md:bg-teak-raised md:p-8 md:pt-14 md:shadow-[0_18px_0_-6px_#1a0e06]">
      <p aria-live="polite" lang={station} className="mb-2 text-center font-display text-2xl font-semibold text-glass">
        {LANGUAGE_INFO[station].greeting}
      </p>
      <RadioDial
        label="Languages Ghar FM speaks"
        stations={[...LANGUAGES]}
        selected={station}
        onSelect={setStation}
      />
      <Grille />
    </div>
  );
}

/** Speaker cloth and two knobs. Only drawn where there is room for a whole radio. */
function Grille() {
  return (
    <div aria-hidden className="mt-6 hidden items-center gap-6 md:flex">
      <Knob angle={-40} />
      <div className="on-cloth flex h-36 flex-1 flex-col justify-evenly rounded-xl border-4 border-brass px-3">
        {[0, 1, 2, 3, 4].map((bar) => (
          <span key={bar} className="h-2 rounded-full bg-teak-raised" />
        ))}
      </div>
      <Knob angle={55} />
    </div>
  );
}

function Knob({ angle }: { angle: number }) {
  return (
    <span
      className="relative size-16 shrink-0 rounded-full border-[6px] border-brass bg-teak shadow-[0_6px_0_#1a0e06]"
      style={{ transform: `rotate(${angle}deg)` }}
    >
      <span className="absolute top-1 left-1/2 h-4 w-1 -translate-x-1/2 rounded bg-cream" />
    </span>
  );
}
