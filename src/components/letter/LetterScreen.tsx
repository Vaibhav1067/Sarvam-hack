"use client";

/** Photograph a letter or a recipe, have it read, and see the words that were found. */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { checkLetter, getFamily, listNotes, sendLetter } from "@/lib/api";
import type { Note } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { keyButton, quietButton } from "@/lib/ui/styles";
import { usePoll } from "@/lib/ui/usePoll";
import { asApiError, useResource } from "@/lib/ui/useResource";
import { FamilyProblem } from "../FamilyProblem";
import { Loading } from "../Loading";
import { Notice } from "../Notice";
import { LetterDrawing } from "./LetterDrawing";
import { PhotoChoice } from "./PhotoChoice";
import { shrink } from "./shrink";

const UNOPENED = "We could not open that photo. Please choose another one.";

export function LetterScreen() {
  const family = useResource(getFamily);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const touched = useRef(false);
  const checking = useRef(false);

  useEffect(() => {
    const url = photo?.url;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [photo]);

  // Reading only goes on while someone asks about it, so a letter left behind is picked up.
  useEffect(() => {
    let current = true;
    Promise.all([getFamily(), listNotes()]).then(
      ([{ me }, { notes }]) => {
        const left = notes.find((n) => n.source === "letter" && n.status === "transcribing" && n.memberId === me.id);
        if (current && left && !touched.current) setNote(left);
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, []);

  const waitingFor = note?.status === "transcribing" ? note.id : null;
  const check = useCallback(async () => {
    if (!waitingFor || checking.current) return;
    checking.current = true;
    try {
      setNote((await checkLetter(waitingFor)).note);
      setProblem("");
    } catch (error) {
      const { code, message } = asApiError(error);
      setProblem(message);
      if (code === "not_found") setNote(null);
    } finally {
      checking.current = false;
    }
  }, [waitingFor]);
  usePoll(waitingFor !== null, check, 3000);

  async function pick(file: File) {
    touched.current = true;
    setProblem("");
    try {
      const blob = await shrink(file);
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setProblem(UNOPENED);
    }
  }

  async function send() {
    if (!photo) return;
    setSending(true);
    setProblem("");
    try {
      setNote((await sendLetter(photo.blob)).note);
      setPhoto(null);
    } catch (error) {
      setProblem(asApiError(error).message);
    } finally {
      setSending(false);
    }
  }

  function startAgain() {
    setNote(null);
    setPhoto(null);
    setProblem("");
  }

  if (family.error?.code === "not_signed_in") {
    return <FamilyProblem error={family.error} retry={family.reload} />;
  }

  const me = family.data?.me;
  const colour = me && memberColours(family.data!.family.members).get(me.id);
  const choosing = !note && !photo;

  return (
    <div className="space-y-5">
      <div className="text-center">
        {choosing ? (
          <div className="mb-6 h-44">{me && colour ? <LetterDrawing colour={colour} language={me.language} /> : null}</div>
        ) : null}
        <h1>Share a letter</h1>
        <p className="mt-2 text-balance text-ink-soft">
          An old letter, a recipe or a diary page. We read it, and the family hears it in the next episode.
        </p>
      </div>

      {problem ? <Notice tone="problem">{problem}</Notice> : null}

      {note?.status === "ready" ? (
        <>
          <h2>This is what we read</h2>
          <p lang={note.languageCode ?? undefined} className="font-display text-2xl leading-snug whitespace-pre-line">
            {note.transcript}
          </p>
          <p className="text-ink-soft">
            The family hears these words in the next episode. If they are not right, delete the letter in the family room.
          </p>
          <Link href="/room" className={`${keyButton} w-full`}>
            Back to your family
          </Link>
          <button type="button" className={`${quietButton} w-full`} onClick={startAgain}>
            Share another
          </button>
        </>
      ) : note?.status === "failed" ? (
        <>
          <Notice tone="problem">{note.error}</Notice>
          <button type="button" className={`${keyButton} w-full`} onClick={startAgain}>
            Try another photo
          </button>
        </>
      ) : note ? (
        <>
          <Loading>Reading your letter</Loading>
          <p className="text-center text-ink-soft">This can take a minute. Keep this page open.</p>
        </>
      ) : (
        <>
          {photo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element -- a picture that is only on this phone */}
              <img src={photo.url} alt="The photo you chose" className="max-h-[60dvh] w-full rounded-xl border-2 border-line object-contain" />
              <button type="button" disabled={sending} className={`${keyButton} w-full`} onClick={send}>
                {sending ? "Sending" : "Read this to the family"}
              </button>
              <PhotoChoice className={quietButton} onPick={pick}>
                Choose another
              </PhotoChoice>
            </>
          ) : (
            <>
              <PhotoChoice camera className={`${keyButton} min-h-20! text-2xl!`} onPick={pick}>
                Take a photo
              </PhotoChoice>
              <PhotoChoice className={`${quietButton} min-h-20! text-2xl!`} onPick={pick}>
                Choose a photo
              </PhotoChoice>
            </>
          )}
          <p className="text-center text-balance text-ink-soft">
            The photo is sent to Sarvam to be read. Your family can see the words.
          </p>
        </>
      )}
    </div>
  );
}
