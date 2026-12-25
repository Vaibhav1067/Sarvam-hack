"use client";

/** The person's own circle in the middle, and around it the people who will hear them. */
import { useEffect, useRef } from "react";
import type { Member } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";
import { useReducedMotion } from "@/lib/ui/useReducedMotion";
import { MemberCircle } from "../MemberCircle";

/** bg-line while we do not know yet who is holding the phone. */
export type CircleColour = VoiceColour | "bg-line";
export type Listener = { member: Member; colour: VoiceColour };

export const bigCircle =
  "relative flex size-(--d) cursor-pointer flex-col items-center justify-center gap-1 rounded-full px-4 text-center " +
  "font-display text-3xl leading-tight font-extrabold text-ink transition-transform active:not-disabled:scale-95";

/** Where the others stand, as shares of the stage, for one to six of them. */
const PLACES: [number, number][][] = [
  [[91, 24]],
  [[9, 26], [91, 72]],
  [[9, 22], [92, 38], [13, 82]],
  [[9, 20], [92, 30], [11, 80], [89, 82]],
  [[9, 19], [92, 24], [8, 52], [89, 82], [13, 84]],
  [[9, 19], [91, 19], [7, 51], [93, 51], [11, 83], [89, 83]],
];

type Props = {
  others: Listener[];
  colour: CircleColour;
  /** Set while recording: the rings behind the circle move with the voice. */
  getLevel?: (() => number) | null;
  children: React.ReactNode;
};

export function Stage({ others, colour, getLevel = null, children }: Props) {
  const places = PLACES[Math.min(others.length, 6) - 1] ?? [];
  // Past six there is no room, so the last place counts the rest.
  const shown = others.length > 6 ? others.slice(0, 5) : others;

  return (
    <div className="relative isolate mx-auto grid h-[calc(var(--d)+max(3.5rem,14dvh-3rem))] w-full max-w-88 place-items-center [--d:clamp(10.5rem,30dvh,14rem)]">
      {getLevel ? <Rings colour={colour} getLevel={getLevel} /> : null}
      {places.map(([x, y], i) => {
        const other = shown[i];
        return (
          <span
            key={other?.member.id ?? "rest"}
            aria-hidden
            className="absolute -translate-1/2 mix-blend-multiply"
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            {other ? (
              <MemberCircle member={other.member} colour={other.colour} spoken={false} className="size-14 text-2xl" />
            ) : (
              <span className="grid size-14 place-items-center rounded-full border-4 border-line font-bold">
                +{others.length - shown.length}
              </span>
            )}
          </span>
        );
      })}
      {children}
    </div>
  );
}

/** Drawn straight to the style every frame, because a voice changes too fast for React state. */
function Rings({ colour, getLevel }: { colour: CircleColour; getLevel: () => number }) {
  const inner = useRef<HTMLSpanElement>(null);
  const outer = useRef<HTMLSpanElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced) return;
    let frame = 0;
    let level = 0;
    const draw = () => {
      // Quick to rise, slower to fall, so it breathes with the words and does not flicker.
      const now = getLevel();
      level += (now - level) * (now > level ? 0.35 : 0.1);
      if (inner.current) inner.current.style.transform = `scale(${1.07 + level * 0.18})`;
      if (outer.current) outer.current.style.transform = `scale(${1.12 + level * 0.34})`;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [getLevel, reduced]);

  const ring = `absolute size-(--d) rounded-full ${colour}`;
  return (
    <>
      <span ref={outer} aria-hidden className={`${ring} opacity-20`} style={{ transform: "scale(1.2)" }} />
      <span ref={inner} aria-hidden className={`${ring} opacity-45`} style={{ transform: "scale(1.1)" }} />
    </>
  );
}
