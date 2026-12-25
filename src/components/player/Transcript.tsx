"use client";

/** The words as they are spoken. The part playing now is lit. Tap a line to hear it. */
import { useEffect, useRef } from "react";
import type { Segment } from "@/lib/contract";

const voiceOf: Partial<Record<Segment["kind"], string>> = {
  original_voice: "Real voice",
  translated_voice: "Translated",
};

export function Transcript({ segments, index, onPick }: {
  segments: Segment[];
  index: number;
  onPick: (index: number) => void;
}) {
  const box = useRef<HTMLOListElement>(null);

  // Scroll only this box, never the page, so the controls stay where the thumb is.
  useEffect(() => {
    const list = box.current;
    const line = list?.children[index] as HTMLElement | undefined;
    if (list && line) list.scrollTo({ top: line.offsetTop - list.clientHeight / 4, behavior: "smooth" });
  }, [index, segments]);

  return (
    <ol
      ref={box}
      aria-label="What is being said"
      className="on-cloth relative h-[max(9rem,calc(100dvh-34rem))] lg:h-80 space-y-1 overflow-y-auto rounded-xl border-4 border-brass p-2"
    >
      {segments.map((segment, i) => (
        <li key={segment.id}>
          <button
            type="button"
            aria-current={i === index ? "true" : undefined}
            onClick={() => onPick(i)}
            className={`block w-full cursor-pointer rounded-lg px-3 py-2 text-left ${
              i === index ? "bg-glass shadow-[inset_6px_0_0_var(--color-needle)]" : ""
            }`}
          >
            <span className="block text-base font-bold text-ink-soft">
              {segment.speakerName}
              {voiceOf[segment.kind] ? `, ${voiceOf[segment.kind]!.toLowerCase()}` : ""}
            </span>
            <span lang={segment.audioLanguage} className="block">
              {segment.text}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
