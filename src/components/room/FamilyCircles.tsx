/** The family drawn as voices: a circle fills once that person has spoken this week. */
import type { CSSProperties } from "react";
import type { Member } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { MemberCircle } from "../MemberCircle";

/** What the family calls them, or their name when two people are called the same. */
function calledBy(member: Member, members: Member[]): string {
  const shared = members.some((other) => other.id !== member.id && other.relation === member.relation);
  return shared ? member.name : member.relation;
}

const together = new Intl.ListFormat("en-GB", { type: "conjunction" });

export function quietLine(members: Member[], meId: string, recorded: Set<string>): string {
  if (members.length === 1) return "Only you so far. Invite someone at home.";
  const quiet = members.filter((member) => !recorded.has(member.id));
  if (quiet.length === 0) return "Everyone has spoken this week.";
  if (quiet.length === members.length) return "Nobody has spoken yet this week.";

  quiet.sort((a, b) => Number(b.id === meId) - Number(a.id === meId));
  const names = quiet.map((member) => (member.id === meId ? "You" : calledBy(member, members)));
  const listed = names.length > 3 ? [...names.slice(0, 2), `${names.length - 2} others`] : names;
  const verb = names.length > 1 || names[0] === "You" ? "have" : "has";
  return `${together.format(listed)} ${verb} not spoken yet this week.`;
}

/** How many circles stand side by side on a phone and on a wider screen. */
function columns(places: number): { phone: number; wide: number } {
  // Four on a phone is two by two. More than three to a row would break names in half.
  const phone = places === 4 ? 2 : Math.min(places, 3);
  return { phone, wide: places <= 6 ? places : Math.ceil(places / 2) };
}

// Each circle is wider than its column, so neighbours print over each other.
const round = "gather aspect-square w-[114%] -mx-[7%] mix-blend-multiply text-[calc(100cqw/var(--cols)*0.42)]";

type Props = {
  members: Member[];
  meId: string;
  /** Null until the notes have arrived, so that nobody is called quiet too early. */
  recorded: Set<string> | null;
};

export function FamilyCircles({ members, meId, recorded }: Props) {
  const colours = memberColours(members);
  const alone = members.length === 1;
  const places = members.length + (alone ? 1 : 0);
  const { phone, wide } = columns(places);
  const gather = (place: number) =>
    ({ "--from-x": `${(place - (places - 1) / 2) * 1.5}rem`, "--from-y": "0px" }) as CSSProperties;

  return (
    <div>
      <div
        className="@container mx-auto max-w-[calc(var(--cols)*9rem)] [--cols:var(--phone)] sm:max-w-[calc(var(--cols)*11rem)] sm:[--cols:var(--wide)]"
        style={{ "--phone": phone, "--wide": wide } as CSSProperties}
      >
        <ul aria-label="Your family this week" className="isolate flex flex-wrap justify-center gap-y-4">
          {members.map((member, place) => {
            const spoken = recorded?.has(member.id) ?? false;
            return (
              <li key={member.id} className="flex w-[calc(100%/var(--cols))] flex-col items-center" style={gather(place)}>
                <MemberCircle
                  member={member}
                  colour={colours.get(member.id)!}
                  spoken={spoken}
                  // Faint until the notes are in, so that empty does not read as silent.
                  className={`${round} ${spoken ? "" : "border-6! text-ink-soft"} ${recorded ? "" : "opacity-40"}`}
                />
                <span className="mt-1.5 px-1 text-center leading-tight">
                  <span className="block font-display text-lg font-bold sm:text-xl">{member.relation}</span>
                  <span className="block text-[1.0625rem] text-ink-soft">
                    {member.name}
                    {member.id === meId ? " (you)" : ""}
                  </span>
                  {recorded ? (
                    <span className="sr-only">{spoken ? ", has spoken this week" : ", has not spoken yet this week"}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
          {alone ? (
            <li className="flex w-[calc(100%/var(--cols))] flex-col items-center" style={gather(1)}>
              {/* The second voice an episode needs. */}
              <a href="#invite-heading" className="group flex w-full flex-col items-center">
                <span
                  aria-hidden
                  className={`${round} grid place-items-center rounded-full border-6 border-dashed border-ink-soft font-display leading-none font-bold text-ink-soft`}
                >
                  +
                </span>
                <span className="mt-1.5 font-display text-xl font-bold underline decoration-2 underline-offset-4">
                  Invite family
                </span>
              </a>
            </li>
          ) : null}
        </ul>
      </div>
      {recorded ? (
        <p className="mx-auto mt-5 max-w-xl text-center font-display text-2xl leading-snug font-semibold text-balance">
          {quietLine(members, meId, recorded)}
        </p>
      ) : null}
    </div>
  );
}
