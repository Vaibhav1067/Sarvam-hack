/** The wait for a show: the family's circles come together as its parts are made. */
import { useState } from "react";
import type { EpisodeProgress, Language, Member } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { MemberCircle } from "../MemberCircle";

type Props = {
  progress: EpisodeProgress | null;
  members?: Member[];
  listener?: Language;
  /** Below a show that is already playing: words and the bar only. */
  quiet?: boolean;
};

/** The message changes a few times a minute, so it may be spoken. */
export function Making({ progress, members = [], listener, quiet = false }: Props) {
  const total = progress?.total ?? 0;
  const done = progress?.done ?? 0;
  return (
    <div className={quiet ? "text-base text-ink-soft" : "text-center"}>
      {!quiet && listener && members.length > 0 ? (
        <Gathering members={members} listener={listener} done={done} total={total} />
      ) : null}
      <p
        role="status"
        className={quiet ? "" : "grid min-h-[2.6em] content-center font-display text-2xl font-semibold text-balance"}
      >
        {progress?.message ?? "Getting started"}
      </p>
      {total > 0 ? (
        <>
          <progress
            value={done}
            max={total}
            aria-label="Parts of the show that are ready"
            className="mt-2 block h-3 w-full appearance-none overflow-hidden rounded-full bg-line [&::-moz-progress-bar]:bg-yours [&::-webkit-progress-bar]:bg-line [&::-webkit-progress-value]:bg-yours"
          />
          <p className="mt-1 text-base text-ink-soft">
            {done} of {total} parts ready
          </p>
        </>
      ) : null}
    </div>
  );
}

/** Yellow is you. Each person slides in over it as the parts in your language are made. */
function Gathering({ members, listener, done, total }: {
  members: Member[];
  listener: Language;
  done: number;
  total: number;
}) {
  // Recordings are ready the moment the script is, so count only from what was ready then.
  const [first, setFirst] = useState<number | null>(null);
  if (total > 0 && first === null) setFirst(done);
  if (total === 0 && first !== null) setFirst(null);

  const colours = memberColours(members);
  const languages = new Set(members.map((member) => member.language)).size;
  // Your language is made first, so your share of what is left is what fills the picture.
  const share = (total - (first ?? done)) / languages;
  const made = total > 0 && done >= total ? 1 : share > 0 ? Math.min(1, (done - (first ?? done)) / share) : 0;
  const together = Math.floor(made * members.length);
  // Widths in hundredths of the picture. More people need smaller circles.
  const size = Math.min(28, 150 / members.length);

  return (
    <div aria-hidden className="@container relative isolate mx-auto mb-2 aspect-square w-[min(100%,42dvh,20rem)]">
      <span
        className={`absolute top-1/2 left-1/2 size-[36cqw] -translate-1/2 rounded-full bg-yours ${
          total === 0 ? "motion-safe:animate-pulse" : ""
        }`}
      />
      {members.map((member, i) => {
        const joined = i < together;
        const angle = ((i / members.length) * 2 - 0.75) * Math.PI;
        const out = joined ? 22 : 50 - size / 2;
        const x = (Math.cos(angle) * out).toFixed(2);
        const y = (Math.sin(angle) * out).toFixed(2);
        return (
          <div
            key={member.id}
            data-together={joined}
            className="absolute top-1/2 left-1/2 mix-blend-multiply transition-transform duration-1000 ease-[cubic-bezier(0.3,1.25,0.5,1)]"
            style={{ width: `${size}cqw`, transform: `translate(-50%, -50%) translate(${x}cqw, ${y}cqw)` }}
          >
            <MemberCircle
              member={member}
              colour={colours.get(member.id)!}
              spoken={joined}
              className="aspect-square w-full text-[9cqw]"
            />
          </div>
        );
      })}
      {/* Above the others, so that your letter stays easy to read when they arrive. */}
      <span
        lang={listener}
        className="absolute top-1/2 left-1/2 -translate-1/2 font-display text-[14cqw] leading-none! font-bold"
      >
        {LANGUAGE_INFO[listener].letter}
      </span>
    </div>
  );
}
