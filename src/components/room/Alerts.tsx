/** Someone sounded unwell. This sits above everything else. */
import type { CallsResponse, Member, Note } from "@/lib/contract";
import { telLink } from "@/lib/ui/format";
import { callButton } from "@/lib/ui/styles";
import { PhoneIcon } from "../icons";

const heardIn: Record<Note["source"], string> = {
  recording: "in their voice note",
  phone: "on the phone",
  letter: "in what they wrote",
};

type Alert = { key: string; name: string; phone: string | null; heard: string };

/**
 * One alert per person. A worrying call carries their number. A worrying note does not,
 * because the browser is never told anyone's number with the family.
 */
export function alertsFor(calls: CallsResponse["alerts"], notes: Note[], members: Member[], meId: string): Alert[] {
  const found = new Map<string, Alert>();
  for (const { memberId, name, phone } of calls) {
    found.set(memberId, { key: memberId, name, phone, heard: heardIn.phone });
  }
  for (const note of notes) {
    if (!note.needsCall || !note.isNew || note.memberId === meId || found.has(note.memberId)) continue;
    const speaker = members.find((member) => member.id === note.memberId);
    if (speaker) {
      found.set(speaker.id, { key: speaker.id, name: speaker.name, phone: null, heard: heardIn[note.source] });
    }
  }
  return [...found.values()];
}

type Props = { calls: CallsResponse["alerts"]; notes: Note[]; members: Member[]; meId: string };

export function Alerts({ calls, notes, members, meId }: Props) {
  return (
    <>
      {alertsFor(calls, notes, members, meId).map((alert) => (
        <div
          key={alert.key}
          role="alert"
          className="mx-auto mb-6 max-w-xl rounded-[2rem] bg-problem px-5 py-5 text-center text-white"
        >
          <p className="font-display text-2xl leading-tight font-extrabold text-balance">Please call {alert.name} now</p>
          <p className="mt-1 mb-4">They did not sound well {alert.heard}.</p>
          {alert.phone ? (
            <a href={telLink(alert.phone)} className={`${callButton} w-full border-2 border-white`}>
              <PhoneIcon />
              {/* A very long name is written in full above. */}
              {alert.name.length > 14 ? "Call now" : `Call ${alert.name}`}
            </a>
          ) : (
            <p className="font-semibold">Find their number in your phone and call them.</p>
          )}
        </div>
      ))}
    </>
  );
}
