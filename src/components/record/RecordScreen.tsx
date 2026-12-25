"use client";

/** One big button. Up to 28 seconds. Listen back, then send. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getFamily, sendNote, type ApiErrorCode } from "@/lib/api";
import { MAX_NOTE_MS } from "@/lib/contract";
import { clearPending, loadPending, savePending } from "@/lib/recorder/pending";
import { useRecorder } from "@/lib/recorder/useRecorder";
import { stationsFor } from "@/lib/ui/dial";
import { clock } from "@/lib/ui/format";
import { announcement, prompts, recorderProblems, sendKeeping } from "@/lib/ui/recording";
import { keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { useOnline } from "@/lib/ui/useOnline";
import { useReducedMotion } from "@/lib/ui/useReducedMotion";
import { asApiError, useResource } from "@/lib/ui/useResource";
import { FamilyProblem } from "../FamilyProblem";
import { MicIcon, StopIcon } from "../icons";
import { Notice } from "../Notice";
import { RadioDial } from "../RadioDial";
import { ListenBack } from "./ListenBack";

const store = { save: savePending, clear: clearPending };

export function RecordScreen() {
  const family = useResource(getFamily);
  const recorder = useRecorder();
  const { state, recording } = recorder;
  const online = useOnline();
  const reduced = useReducedMotion();
  const [prompt, setPrompt] = useState(0);
  const [kept, setKept] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState<{ code: ApiErrorCode; message: string } | null>(null);

  // A recording that never reached the server is offered again, unless a new one has started.
  const restore = useRef(recorder.restore);
  const started = useRef(false);
  useEffect(() => {
    let current = true;
    loadPending().then(
      (pending) => {
        if (current && pending && !started.current) {
          restore.current(pending);
          setKept(true);
        }
      },
      () => {},
    );
    return () => {
      current = false;
    };
  }, []);

  // Keep it as soon as it exists, so closing the page does not lose it.
  useEffect(() => {
    if (recording) savePending(recording).catch(() => {});
  }, [recording]);

  const waiting = state === "idle" || state === "error";
  useEffect(() => {
    if (!waiting || reduced) return;
    const timer = window.setInterval(() => setPrompt((n) => (n + 1) % prompts.length), 8000);
    return () => window.clearInterval(timer);
  }, [waiting, reduced]);

  function begin() {
    started.current = true;
    setSent(false);
    setKept(false);
    setFailure(null);
    void recorder.start();
  }

  function again() {
    recorder.discard();
    begin();
  }

  async function send() {
    if (!recording) return;
    setSending(true);
    setFailure(null);
    try {
      await sendKeeping(recording, () => sendNote(recording), store);
      recorder.discard();
      setKept(false);
      setSent(true);
    } catch (error) {
      const { code, message } = asApiError(error);
      setFailure({ code, message });
    } finally {
      setSending(false);
    }
  }

  if (family.error?.code === "not_signed_in") {
    return <FamilyProblem error={family.error} retry={family.reload} />;
  }

  const recordingNow = state === "recording";
  const seconds = Math.ceil(recorder.remainingMs / 1000);

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      <h1>Record your voice note</h1>

      {family.data ? (
        <div className="w-full">
          <RadioDial
            label="Your family's languages"
            stations={stationsFor(family.data.family.members)}
            selected={family.data.me.language}
            travel={
              recordingNow ? { progress: recorder.elapsedMs / MAX_NOTE_MS, getLevel: recorder.getLevel } : null
            }
          />
        </div>
      ) : null}

      <p role="status" aria-live="polite" className="sr-only">
        {announcement(state, recorder.remainingMs)}
      </p>

      {sent ? (
        <Notice title="Sent to your family">Everyone will hear it in the next episode.</Notice>
      ) : null}
      {!online ? (
        <Notice>You are offline. You can still record. Send it when the network is back.</Notice>
      ) : null}
      {state === "error" && recorder.error ? (
        <Notice tone="problem">{recorderProblems[recorder.error]}</Notice>
      ) : null}

      {state === "review" && recording ? (
        <div className="flex w-full flex-col gap-4">
          {kept ? <Notice>This is your recording from before. It has not been sent yet.</Notice> : null}
          <p className="font-display text-3xl font-bold">
            Your recording, {clock(recording.durationMs)}
          </p>
          <ListenBack url={recording.url} />
          {failure ? (
            <Notice tone="problem">
              {failure.message} Your recording is safe on this phone.
              {failure.code === "not_signed_in" ? (
                <Link href="/join" className={`${textLink} ml-2`}>
                  Join your family
                </Link>
              ) : null}
            </Notice>
          ) : null}
          <button type="button" disabled={sending} className={`${keyButton} min-h-20! text-2xl!`} onClick={send}>
            {sending ? "Sending" : failure ? "Try sending again" : "Send to the family"}
          </button>
          <button type="button" disabled={sending} className={quietButton} onClick={again}>
            Record again
          </button>
        </div>
      ) : (
        <>
          {recordingNow ? (
            <p aria-hidden className="font-display text-7xl leading-none font-extrabold tabular-nums">
              {seconds}
              <span className="block text-xl font-semibold text-fg-soft">
                {seconds === 1 ? "second left" : "seconds left"}
              </span>
            </p>
          ) : (
            <p className="min-h-24 content-center font-display text-3xl leading-snug font-semibold text-glass">
              {prompts[prompt]}
            </p>
          )}

          <button
            type="button"
            disabled={state === "asking"}
            onClick={recordingNow ? recorder.stop : begin}
            className="flex size-52 cursor-pointer flex-col items-center justify-center gap-2 rounded-full border-8 border-brass bg-needle font-display text-3xl font-bold text-cream shadow-[0_10px_0_#1a0e06] active:translate-y-1.5 active:shadow-[0_4px_0_#1a0e06] disabled:opacity-70"
          >
            {recordingNow ? <StopIcon className="size-16" /> : <MicIcon className="size-16" />}
            {recordingNow ? "Stop" : state === "asking" ? "Wait" : "Record"}
          </button>

          {state === "asking" ? (
            <p role="status">Your phone is asking about the microphone. Tap Allow.</p>
          ) : recordingNow ? (
            <p className="text-fg-soft">Speak as you would at the dinner table. It stops by itself.</p>
          ) : (
            <button type="button" className={textLink} onClick={() => setPrompt((n) => (n + 1) % prompts.length)}>
              Ask me something else
            </button>
          )}
        </>
      )}

      <Link href="/room" className={textLink}>
        {sent ? "Back to your family" : "Go to the family room"}
      </Link>
    </div>
  );
}
