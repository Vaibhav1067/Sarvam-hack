"use client";

/** The voice notes and how far each one has got. */
import { useState } from "react";
import { deleteNote, retryNote } from "@/lib/api";
import type { Member, Note } from "@/lib/contract";
import { day, seconds } from "@/lib/ui/format";
import { quietButton, textLink } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { splitByWeek } from "@/lib/ui/week";
import { ConfirmDialog } from "../ConfirmDialog";
import { Notice } from "../Notice";

type Props = { notes: Note[]; members: Member[]; me: Member; now: number; onChanged: () => void };

function stateOf(note: Note): string {
  switch (note.status) {
    case "uploaded":
      return "Waiting to be written down";
    case "transcribing":
      return "Being written down";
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
    return (
      <li key={note.id} className="border-t-2 border-line py-3">
        <p className="flex items-baseline justify-between gap-3">
          <span className="font-display text-xl font-bold">
            {speaker ? `${speaker.relation}, ${speaker.name}` : "Someone in the family"}
          </span>
          <span className="shrink-0 text-base text-ink-soft">
            {day(note.createdAt)}, {seconds(note.durationMs)}
          </span>
        </p>
        {note.transcript ? (
          <p lang={note.languageCode ?? undefined} className="mt-1">
            {note.transcript}
          </p>
        ) : null}
        <p className={`mt-1 text-base font-semibold ${note.status === "failed" ? "text-problem" : "text-ink-soft"}`}>
          {note.source === "phone" ? "From a phone call. " : ""}
          {stateOf(note)}
        </p>
        <div className="flex flex-wrap items-center gap-x-4">
          {note.status === "failed" ? (
            <button
              type="button"
              disabled={busy === note.id}
              className={`${quietButton} mt-2`}
              onClick={() => run(note.id, () => retryNote(note.id))}
            >
              {busy === note.id ? "Trying" : "Try again"}
            </button>
          ) : null}
          {note.memberId === me.id || note.source === "phone" ? (
            <button type="button" className={textLink} onClick={() => setDoomed(note)}>
              Delete<span className="sr-only"> the note from {day(note.createdAt)}</span>
            </button>
          ) : null}
        </div>
      </li>
    );
  };

  return (
    <section aria-labelledby="notes-heading">
      <h2 id="notes-heading" className="mb-2">
        Voice notes
      </h2>
      {failure ? <Notice tone="problem">{failure}</Notice> : null}
      {notes.length === 0 ? (
        <p className="border-t-2 border-line py-3">
          No voice notes yet. Record yours, then ask someone at home to record one.
        </p>
      ) : null}
      {thisWeek.length > 0 ? <ul>{thisWeek.map(row)}</ul> : null}
      {earlier.length > 0 ? (
        <details>
          <summary className="min-h-14 cursor-pointer content-center font-semibold text-ink-soft">
            Earlier notes ({earlier.length})
          </summary>
          <ul>{earlier.map(row)}</ul>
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
        <p>
          {doomed?.source === "phone" ? "What was said on this call" : "Your recording"} is removed for good. Episodes
          that use this note are removed as well.
        </p>
      </ConfirmDialog>
    </section>
  );
}
