"use client";

/**
 * The tuning glass of an old radio. The stations are the family's languages, each in its own
 * script. The needle is moved by requestAnimationFrame and a transform, never by React state.
 */
import { useEffect, useRef } from "react";
import type { Language } from "@/lib/contract";
import { layoutStations } from "@/lib/ui/dial";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { useReducedMotion } from "@/lib/ui/useReducedMotion";

type Props = {
  stations: Language[];
  /** The language being listened in. Its station is lit. */
  selected?: Language | null;
  /** Where the needle rests. Defaults to the selected station. */
  needle?: Language | null;
  /** Makes the stations tappable. */
  onSelect?: (language: Language) => void;
  /**
   * While recording the needle crosses the glass with the countdown and trembles with the
   * loudness of the voice.
   */
  travel?: { progress: number; getLevel: () => number } | null;
  label: string;
};

export function RadioDial({ stations, selected = null, needle, onSelect, travel = null, label }: Props) {
  const reduced = useReducedMotion();
  const { rows, stations: placed } = layoutStations(stations);
  // Tappable stations get the full button height that older thumbs need.
  const rowHeight = onSelect ? 56 : 48;
  const rest = placed.find((station) => station.language === (needle ?? selected))?.x ?? 0.5;

  const hand = useRef<HTMLDivElement>(null);
  const position = useRef(0.04);
  const live = useRef(travel);
  const travelling = travel !== null;

  useEffect(() => {
    live.current = travel;
  }, [travel]);

  useEffect(() => {
    let frame = 0;
    let before: number | null = null;
    const draw = (now: number) => {
      const elapsed = before === null ? 16 : Math.min(now - before, 100);
      before = now;
      const moving = live.current;
      let target = rest;
      if (moving) {
        const progress = reduced ? Math.floor(moving.progress * 28) / 28 : moving.progress;
        target = 0.04 + 0.92 * Math.min(1, Math.max(0, progress));
      }
      position.current = reduced
        ? target
        : position.current + (target - position.current) * (1 - Math.exp(-elapsed / 140));
      const settled = !moving && Math.abs(target - position.current) < 0.001;
      if (settled) position.current = target;
      const tremble = moving && !reduced ? Math.sin(now / 23) * moving.getLevel() * 0.014 : 0;
      if (hand.current) hand.current.style.transform = `translateX(${(position.current + tremble) * 100}%)`;
      if (!settled) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [rest, travelling, reduced]);

  return (
    <div
      role="group"
      aria-label={label}
      className="relative overflow-hidden rounded-2xl border-[5px] border-brass bg-glass text-ink shadow-[0_0_0_2px_#1a0e06,0_0_28px_2px_rgba(244,199,102,0.38)]"
    >
      {/* The start is a transform too. A translate class is another property and would be added to it. */}
      <div ref={hand} aria-hidden className="pointer-events-none absolute inset-0" style={{ transform: "translateX(4%)" }}>
        <div className="absolute inset-y-0 -left-[2px] w-1 bg-needle shadow-[3px_0_4px_rgba(60,20,0,0.35)]" />
      </div>

      <div className="relative mt-3" style={{ height: rows * rowHeight }}>
        {placed.map(({ language, x, row }) => {
          const { own, english } = LANGUAGE_INFO[language];
          const tuned = language === selected;
          const face = (
            <span
              className={`block rounded-full px-2.5 py-0.5 font-display text-[1.0625rem] font-semibold whitespace-nowrap [font-stretch:92%] ${
                tuned ? "bg-ink text-glass" : "bg-glass"
              }`}
            >
              <span lang={language}>{own}</span>
              {language === "en-IN" ? null : <span className="sr-only">, {english}</span>}
            </span>
          );
          const style = { left: `${x * 100}%`, top: row * rowHeight, height: rowHeight };
          const place = "absolute flex min-w-14 -translate-x-1/2 items-center justify-center";
          return onSelect ? (
            <button
              key={language}
              type="button"
              aria-pressed={tuned}
              onClick={() => onSelect(language)}
              className={`${place} cursor-pointer rounded-full`}
              style={style}
            >
              {face}
            </button>
          ) : (
            <span key={language} className={place} style={style}>
              {face}
            </span>
          );
        })}
      </div>

      {/* The printed scale under the stations. */}
      <svg aria-hidden className="relative block h-5 w-full" preserveAspectRatio="none" viewBox="0 0 100 10">
        {Array.from({ length: 49 }, (_, i) => (
          <line
            key={i}
            x1={2 + i * 2}
            x2={2 + i * 2}
            y1={i % 6 === 0 ? 1 : 4}
            y2={8}
            stroke="currentColor"
            strokeWidth={i % 6 === 0 ? 1.5 : 1}
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
    </div>
  );
}
