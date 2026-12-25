/** Who listens in which language, and who can be phoned for a story. */
import type { CallsResponse, Member } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { MemberCircle } from "../MemberCircle";
import { StoryCall } from "./StoryCall";

type Props = {
  members: Member[];
  me: Member;
  /** Null until the notes have arrived. */
  recorded: Set<string> | null;
  calls: CallsResponse | null;
  onCallPlaced: () => void;
};

export function FamilyList({ members, me, recorded, calls, onCallPlaced }: Props) {
  const colours = memberColours(members);
  return (
    <ul className="space-y-4">
      {members.map((member) => {
        return (
          <li key={member.id} className="flex gap-3">
            <MemberCircle member={member} colour={colours.get(member.id)!} spoken={recorded?.has(member.id) ?? false} className="size-12 text-xl" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-xl leading-tight font-bold">
                {member.relation}, {member.name}
                {member.id === me.id ? " (you)" : ""}
              </p>
              <p className="text-[1.0625rem] text-ink-soft">
                Listens in <span lang={member.language}>{LANGUAGE_INFO[member.language].own}</span>
              </p>
              {calls?.enabled && member.canBeCalled && member.id !== me.id ? (
                <StoryCall
                  member={member}
                  latest={calls.calls.find((call) => call.memberId === member.id)}
                  onPlaced={onCallPlaced}
                />
              ) : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
