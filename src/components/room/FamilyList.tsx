/** Who is in the family and who has been heard this week. */
import type { CallsResponse, Member } from "@/lib/contract";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { StoryCall } from "./StoryCall";

type Props = {
  members: Member[];
  me: Member;
  recorded: Set<string>;
  calls: CallsResponse | null;
  onCallPlaced: () => void;
};

export function FamilyList({ members, me, recorded, calls, onCallPlaced }: Props) {
  return (
    <ul>
      {members.map((member) => {
        const heard = recorded.has(member.id);
        return (
          <li key={member.id} className="border-t-2 border-line py-3">
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className={`size-5 shrink-0 rounded-full border-2 ${heard ? "border-call bg-call" : "border-ink-soft bg-transparent"}`}
              />
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-bold">
                  {member.relation}, {member.name}
                  {member.id === me.id ? " (you)" : ""}
                </p>
                <p className="text-base text-ink-soft">
                  {heard ? "Recorded this week" : "Not recorded yet this week"}, listens in{" "}
                  <span lang={member.language}>{LANGUAGE_INFO[member.language].own}</span>
                </p>
              </div>
            </div>
            {calls?.enabled && member.canBeCalled && member.id !== me.id ? (
              <StoryCall
                member={member}
                latest={calls.calls.find((call) => call.memberId === member.id)}
                onPlaced={onCallPlaced}
              />
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
