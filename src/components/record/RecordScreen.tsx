"use client";

/** One big circle. Up to 28 seconds. Listen back, then send. */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { getFamily, sendNote, type ApiErrorCode } from "@/lib/api";
import { clearPending, loadPending, savePending } from "@/lib/recorder/pending";
import { useRecorder } from "@/lib/recorder/useRecorder";
import { memberColours } from "@/lib/ui/circles";
import { clock } from "@/lib/ui/format";
import { announcement, prompts, recorderProblems, sendKeeping } from "@/lib/ui/recording";
import { keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { useOnline } from "@/lib/ui/useOnline";
import { useReducedMotion } from "@/lib/ui/useReducedMotion";
import { asApiError, useResource } from "@/lib/ui/useResource";
import { FamilyProblem } from "../FamilyProblem";
import { MicIcon, StopIcon } from "../icons";
import { Notice } from "../Notice";
import { Joined } from "./Joined";
import { ListenBack } from "./ListenBack";
import { bigCircle, Stage, type CircleColour, type Listener } from "./Stage";

const store = { save: savePending, clear: clearPending };
const sentWords = "Everyone will hear it in the next episode.";
const names = new Intl.ListFormat("en-IN");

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
  const members = family.data?.family.members ?? [];
  const me = family.data?.me;
  const colours = memberColours(members);
  const colour: CircleColour = (me && colours.get(me.id)) ?? (family.loading ? "bg-line" : "bg-orchid");
  const others: Listener[] = members
    .filter((member) => member.id !== me?.id)
    .map((member) => ({ member, colour: colours.get(member.id)! }));
  const listeners =
    others.length > 3
      ? [...others.slice(0, 2).map((one) => one.member.name), `${others.length - 2} others`]
      : others.map((one) => one.member.name);
  const celebrating = sent && state === "idle";

  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p role="status" aria-live="polite" className="sr-only">
        {celebrating ? `Sent to your family. ${sentWords}` : announcement(state, recorder.remainingMs)}
      </p>

      {celebrating ? (
        <>
          <h1 className="pt-6">Sent to your family</h1>
          <p className="text-xl text-balance">{sentWords}</p>
          {me ? <Joined members={members} me={me} /> : null}
          <Link href="/room" className={`${keyButton} w-full`}>
            Back to your family
          </Link>
          <button type="button" className={`${quietButton} w-full`} onClick={begin}>
            Record another
          </button>
        </>
      ) : (
        <>
          {/* A fixed height, so the circle stays under the same thumb from one step to the next. */}
          <h1 className="grid min-h-[2.4em] w-full content-end text-[2rem] leading-[1.15]!">
            {state === "review" && recording ? `Your recording, ${clock(recording.durationMs)}` : prompts[prompt]}
          </h1>
          <div className="grid h-18 place-items-center">
            {recordingNow ? (
              <p aria-hidden className="flex items-baseline gap-2.5 font-display leading-none!">
                <span className="text-7xl font-extrabold tabular-nums">{seconds}</span>
                <span className="text-2xl font-semibold">{seconds === 1 ? "second left" : "seconds left"}</span>
              </p>
            ) : state === "review" ? (
              <p className="text-ink-soft">Tap your circle to hear it.</p>
            ) : state === "asking" ? null : (
              <button type="button" className={textLink} onClick={() => setPrompt((n) => (n + 1) % prompts.length)}>
                Ask me something else
              </button>
            )}
          </div>

          {state === "review" && recording ? (
            <div className="flex w-full flex-col items-center gap-3">
              <ListenBack url={recording.url} colour={colour} others={others} />
              {kept ? <Notice>This is your recording from before. It has not been sent yet.</Notice> : null}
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
              <button type="button" disabled={sending} className={`${keyButton} min-h-20! w-full text-2xl!`} onClick={send}>
                {sending ? "Sending" : failure ? "Try sending again" : "Send to the family"}
              </button>
              <button type="button" disabled={sending} className={`${quietButton} w-full`} onClick={again}>
                Record again
              </button>
            </div>
          ) : (
            <>
              <Stage others={others} colour={colour} getLevel={recordingNow ? recorder.getLevel : null}>
                <button
                  type="button"
                  disabled={state === "asking"}
                  onClick={recordingNow ? recorder.stop : begin}
                  className={`${bigCircle} ${colour}`}
                >
                  {recordingNow ? <StopIcon className="size-20" /> : <MicIcon className="size-16" />}
                  {recordingNow ? "Stop" : state === "asking" ? "Wait" : "Record"}
                </button>
              </Stage>

              {state === "error" && recorder.error ? (
                <Notice tone="problem">{recorderProblems[recorder.error]}</Notice>
              ) : null}
              {state === "asking" ? (
                <p role="status">Your phone is asking about the microphone. Tap Allow.</p>
              ) : recordingNow ? (
                <p className="text-balance text-ink-soft">Speak as you would at the dinner table. It stops by itself.</p>
              ) : listeners.length > 0 ? (
                <p className="text-balance text-ink-soft">{names.format(listeners)} will hear it.</p>
              ) : null}
            </>
          )}
        </>
      )}

      {!online ? (
        <Notice>You are offline. You can still record. Send it when the network is back.</Notice>
      ) : null}
      {celebrating ? null : (
        <Link href="/room" className={textLink}>
          Go to the family room
        </Link>
      )}
    </div>
  );
}
