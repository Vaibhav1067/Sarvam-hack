"use client";

/** The languages of Ghar FM as voices that overlap. Tap one and it says hello. */
import { useState, type CSSProperties } from "react";
import type { Language } from "@/lib/contract";
import { LANGUAGE_INFO } from "@/lib/ui/languages";

/**
 * Middle and width of each circle, in hundredths of the drawing's width. Neighbours are
 * chosen so that the overprinted colours stay warm: green only ever touches yellow.
 */
const VOICES: { language: Language; x: number; y: number; size: number; colour: string }[] = [
  { language: "hi-IN", x: 25, y: 29, size: 48, colour: "bg-pink" },
  { language: "en-IN", x: 60, y: 19, size: 37, colour: "bg-yours" },
  { language: "ta-IN", x: 56, y: 52, size: 44, colour: "bg-orange" },
  { language: "te-IN", x: 88, y: 31, size: 33, colour: "bg-green" },
  { language: "kn-IN", x: 28, y: 68, size: 34, colour: "bg-orchid" },
  { language: "bn-IN", x: 86, y: 63, size: 32, colour: "bg-yours" },
  { language: "gu-IN", x: 6, y: 58, size: 23, colour: "bg-pink" },
  { language: "pa-IN", x: 62, y: 80, size: 21, colour: "bg-pink" },
];

/** The largest type that keeps a greeting inside its circle, one word to a line. */
function greetingSize(greeting: string, size: number): number {
  const words = greeting.split(" ");
  const letters = new Intl.Segmenter();
  const longest = Math.max(...words.map((word) => [...letters.segment(word)].length));
  return Math.min(size / (longest + 0.6), size / (words.length * 1.7));
}

export function HomeVoices() {
  const [spoken, setSpoken] = useState<Language | null>(null);
  return (
    <div role="group" aria-label="Languages Ghar FM speaks" className="@container relative isolate w-full">
      <div className="h-[91cqw]" />
      {VOICES.map(({ language, x, y, size, colour }) => {
        const { english, greeting, letter } = LANGUAGE_INFO[language];
        const open = spoken === language;
        return (
          <button
            key={language}
            type="button"
            aria-pressed={open}
            onClick={() => setSpoken(open ? null : language)}
            className={`gather absolute grid -translate-1/2 cursor-pointer place-items-center rounded-full mix-blend-multiply transition-[scale] duration-300 active:scale-95 ${colour}`}
            style={
              {
                left: `${x}cqw`,
                top: `${y}cqw`,
                width: `${size}cqw`,
                height: `${size}cqw`,
                "--from-x": `${(x - 50) * 0.7}cqw`,
                "--from-y": `${(y - 45) * 0.7}cqw`,
              } as CSSProperties
            }
          >
            <span className="sr-only">Say hello in {english}</span>
            <span
              aria-hidden
              lang={language}
              className={`font-display leading-tight! font-bold ${open ? "w-min wrap-normal" : ""}`}
              style={{ fontSize: `${open ? greetingSize(greeting, size) : size * 0.5}cqw` }}
            >
              {open ? greeting : letter}
            </span>
          </button>
        );
      })}
      <p role="status" className="sr-only">
        {spoken ? <span lang={spoken}>{LANGUAGE_INFO[spoken].greeting}</span> : null}
      </p>
    </div>
  );
}
