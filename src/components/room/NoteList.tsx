"use client";

/** What everyone has said, each beside their circle, and how far each note has got. */
import { useState } from "react";
import { deleteNote, retryNote } from "@/lib/api";
import type { Member, Note } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { day, seconds } from "@/lib/ui/format";
import { quietButton, textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { splitByWeek } from "@/lib/ui/week";
import { ConfirmDialog } from "../ConfirmDialog";
import { MemberCircle } from "../MemberCircle";
import { Notice } from "../Notice";

type Props = { notes: Note[]; members: Member[]; me: Member; now: number; onChanged: () => void };

const from: Record<Note["source"], string> = { recording: "", phone: "From a phone call. ", letter: "From a letter. " };

const doing: Record<Note["source"], string> = {
  recording: "Your recording is removed",
  phone: "What was said on this call is removed",
  letter: "This letter is removed",
};

function stateOf(note: Note): string {
  switch (note.status) {
    case "uploaded":
      return note.source === "letter" ? "Waiting to be read" : "Waiting to be written down";
    case "transcribing":
      return note.source === "letter" ? "Being read" : "Being written down";
    case "failed":
      return note.error ?? "This one did not come through.";
    default:
      return note.isNew ? "Ready for the next show" : "Already in a show";
  }
}

export function NoteList({ notes, members, me, now, onChanged }: Props) {
  const [doomed, setDoomed] = useState<Note | null>(null);
  const [busy, setBusy] = useState("");
  const [failure, setFailure] = useState("");
  const { thisWeek, earlier } = splitByWeek(notes, now);
  const colours = memberColours(members);

  async function run(id: string, work: () => Promise<unknown>) {
    setBusy(id);
    setFailure("");
    try {
      await work();
      onChanged();
    } catch (error) {
      setFailure(asApiError(error).message);
    } finally {
      setBusy("");
      setDoomed(null);
    }
  }

  const row = (note: Note) => {
    const speaker = members.find((member) => member.id === note.memberId);
    // Only a recording has a length to tell.
    const length = note.source === "letter" ? "" : `, ${seconds(note.durationMs)}`;
    return (
      <li key={note.id} className="flex gap-3">
        {speaker ? (
          <MemberCircle member={speaker} colour={colours.get(speaker.id)!} className="size-14 text-2xl" />
        ) : (
          <span aria-hidden className="size-14 shrink-0 rounded-full bg-line" />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-display text-xl leading-tight font-bold">
            {speaker ? `${speaker.relation}, ${speaker.name}` : "Someone in the family"}
          </p>
          <p className="text-[1.0625rem] text-ink-soft">
            {day(note.createdAt)}
            {length}
          </p>
          {note.transcript ? (
            <p lang={note.languageCode ?? undefined} className="mt-1 font-display text-xl leading-snug">
              {note.transcript}
            </p>
          ) : null}
          <p className={`mt-1 text-[1.0625rem] font-semibold ${note.status === "failed" ? "text-problem" : "text-ink-soft"}`}>
            {from[note.source]}
            {stateOf(note)}
          </p>
          <div className="flex flex-wrap items-center gap-x-4">
            {note.status === "failed" && note.source !== "letter" ? (
              <button
                type="button"
                disabled={busy === note.id}
                className={`${quietButton} mt-2`}
                onClick={() => run(note.id, () => retryNote(note.id))}
              >
                {busy === note.id ? "Trying" : "Try again"}
              </button>
            ) : null}
            {/* Nobody can sign in as the person who spoke on the phone, so anyone may remove that. */}
            {note.memberId === me.id || note.source === "phone" ? (
              <button type="button" className={textLink} onClick={() => setDoomed(note)}>
                Delete<span className="sr-only"> the note from {day(note.createdAt)}</span>
              </button>
            ) : null}
          </div>
        </div>
      </li>
    );
  };

  return (
    <section aria-labelledby="notes-heading">
      <h2 id="notes-heading" className="mb-4">
        Voice notes
      </h2>
      {failure ? <Notice tone="problem">{failure}</Notice> : null}
      {notes.length === 0 ? <p>No voice notes yet. Record yours, then ask someone at home to record one.</p> : null}
      {thisWeek.length > 0 ? <ul className="space-y-6">{thisWeek.map(row)}</ul> : null}
      {earlier.length > 0 ? (
        <details className="mt-4">
          <summary className="min-h-14 cursor-pointer content-center font-semibold text-ink-soft">
            Earlier notes ({earlier.length})
          </summary>
          <ul className="mt-2 space-y-6">{earlier.map(row)}</ul>
        </details>
      ) : null}
      <ConfirmDialog
        open={doomed !== null}
        title="Delete this voice note?"
        confirmLabel="Delete the note"
        cancelLabel="Keep it"
        busy={busy !== ""}
        onCancel={() => setDoomed(null)}
        onConfirm={() => doomed && run(doomed.id, () => deleteNote(doomed.id))}
      >
        <p>{doing[doomed?.source ?? "recording"]} for good. Episodes that use this note are removed as well.</p>
      </ConfirmDialog>
    </section>
  );
}
