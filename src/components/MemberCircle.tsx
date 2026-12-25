/** A family member as a circle in their own colour. It is filled once they have spoken this week. */
import type { Member } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";
import { LANGUAGE_INFO } from "@/lib/ui/languages";

/** The same four colours as an outline, written out because Tailwind reads the source. */
const OUTLINES: Record<VoiceColour, string> = {
  "bg-pink": "border-pink",
  "bg-green": "border-green",
  "bg-orange": "border-orange",
  "bg-orchid": "border-orchid",
};

const PLACES: { letter: string; colour: VoiceColour }[] = [
  { letter: "अ", colour: "bg-pink" },
  { letter: "அ", colour: "bg-green" },
  { letter: "A", colour: "bg-orange" },
  { letter: "అ", colour: "bg-orchid" },
];

/** Four places in a family. The empty ones are for whoever comes next. */
export function Gathering({ filled }: { filled: number }) {
  return (
    <div aria-hidden className="isolate flex justify-center">
      {PLACES.map(({ letter, colour }, place) => (
        <span
          key={colour}
          className={`-mx-2 grid size-20 place-items-center rounded-full border-4 font-display text-3xl leading-none font-bold mix-blend-multiply ${
            place < filled ? `${colour} ${OUTLINES[colour]}` : "border-dashed border-ink-soft text-ink-soft"
          }`}
        >
          {place < filled ? letter : "+"}
        </span>
      ))}
    </div>
  );
}

type Props = {
  member: Pick<Member, "language">;
  colour: VoiceColour;
  spoken?: boolean;
  /** Sets the size, for example "size-14 text-2xl". */
  className?: string;
};

/** The name always stands beside it, so a screen reader can skip the circle. */
export function MemberCircle({ member, colour, spoken = true, className = "size-14 text-2xl" }: Props) {
  return (
    <span
      aria-hidden
      lang={member.language}
      className={`grid shrink-0 place-items-center rounded-full border-4 font-display leading-none! font-bold ${
        OUTLINES[colour]
      } ${spoken ? colour : "bg-white"} ${className}`}
    >
      {LANGUAGE_INFO[member.language].letter}
    </span>
  );
}
