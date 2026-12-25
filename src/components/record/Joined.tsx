"use client";

/** The moment after sending: your circle drops in among the family's. */
import { useEffect, useRef, useState } from "react";
import { listNotes } from "@/lib/api";
import type { Member } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { useReducedMotion } from "@/lib/ui/useReducedMotion";
import { useResource } from "@/lib/ui/useResource";
import { recordedThisWeek } from "@/lib/ui/week";
import { MemberCircle } from "../MemberCircle";

export function Joined({ members, me }: { members: Member[]; me: Member }) {
  const notes = useResource(listNotes);
  const [now] = useState(() => Date.now());
  const row = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const colours = memberColours(members);
  const spoken = recordedThisWeek(notes.data?.notes ?? [], now);
  const size = members.length > 4 ? "size-16 text-3xl" : "size-22 text-4xl";
  const mine = members.findIndex((member) => member.id === me.id);

  // Yours starts as big as the button was, about where it was, and settles into the row.
  useEffect(() => {
    const box = row.current;
    if (reduced || !box) return;
    const circles = [...box.children] as HTMLElement[];
    const middle = (circles.length - 1) / 2;
    circles.forEach((circle, i) => {
      const toMiddle = box.clientWidth / 2 - circle.offsetLeft - circle.offsetWidth / 2;
      const from =
        i === mine
          ? `translate(${toMiddle}px, 8rem) scale(2.4)`
          : `translateX(${(i - middle) * 2.5}rem) scale(0.8)`;
      // Missing in old browsers and in tests, where the circles are simply there.
      circle.animate?.([{ transform: from }, { transform: "none" }], {
        duration: i === mine ? 900 : 600,
        easing: "cubic-bezier(0.25, 1.2, 0.4, 1)",
      });
    });
  }, [mine, reduced]);

  return (
    <div ref={row} data-joined className="relative flex w-full flex-wrap justify-center py-12 pl-3">
      {members.map((member) => (
        <MemberCircle
          key={member.id}
          member={member}
          colour={colours.get(member.id)!}
          spoken={member.id === me.id || spoken.has(member.id)}
          className={`-ml-3 mix-blend-multiply ${size}`}
        />
      ))}
    </div>
  );
}
