"use client";

/** The words as they are spoken. The part playing now is dark. Tap a line to hear it. */
import { useEffect, useRef } from "react";
import type { Segment } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";

const voiceOf: Partial<Record<Segment["kind"], string>> = {
  original_voice: "real voice",
  translated_voice: "translated",
};

export function Transcript({ segments, colours, index, onPick }: {
  segments: Segment[];
  colours: Map<string, VoiceColour>;
  index: number;
  onPick: (index: number) => void;
}) {
  const box = useRef<HTMLOListElement>(null);

  // Scroll only this box, never the page, so the controls stay where the thumb is.
  useEffect(() => {
    const list = box.current;
    const line = list?.children[index] as HTMLElement | undefined;
    if (list && line) list.scrollTo({ top: line.offsetTop - 6, behavior: "smooth" });
  }, [index, segments]);

  return (
    <ol
      ref={box}
      aria-label="What is being said"
      className="relative -mx-5 h-[max(8.5rem,calc(75dvh-26.5rem))] overflow-y-auto [scrollbar-width:none] px-2 pb-10 [mask-image:linear-gradient(transparent_6px,#000_14px_75%,transparent)] lg:h-72"
    >
      {segments.map((segment, i) => (
        <li key={segment.id}>
          <button
            type="button"
            aria-current={i === index ? "true" : undefined}
            onClick={() => onPick(i)}
            className={`block w-full cursor-pointer rounded-xl px-3 py-2 text-left ${i === index ? "" : "text-ink-soft"}`}
          >
            <span className="flex items-center gap-2 text-base">
              <Dots kind={segment.kind} colour={segment.memberId ? colours.get(segment.memberId) : undefined} />
              {segment.speakerName}
              {voiceOf[segment.kind] ? `, ${voiceOf[segment.kind]}` : ""}
            </span>
            <span
              lang={segment.audioLanguage}
              className={`block font-display text-[1.375rem] leading-snug ${i === index ? "font-semibold" : ""}`}
            >
              {segment.text}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}

/** The same circles as on the stage, small: theirs, yours, or yours over theirs. */
function Dots({ kind, colour }: { kind: Segment["kind"]; colour?: string }) {
  const dot = "size-3.5 rounded-full mix-blend-multiply";
  return (
    <span aria-hidden className="isolate flex">
      {colour ? <span className={`${dot} ${colour}`} /> : null}
      {kind === "original_voice" ? null : <span className={`${dot} bg-yours ${colour ? "-ml-1.5" : ""}`} />}
    </span>
  );
}
