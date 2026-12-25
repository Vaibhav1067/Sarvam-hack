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
