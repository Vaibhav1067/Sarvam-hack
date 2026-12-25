"use client";

/** Record a video wish, watch it back, and send it or try again. */
import { useState } from "react";
import { sendWish } from "@/lib/api";
import { MAX_WISH_MS, type Wish } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";
import { keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { useOnline } from "@/lib/ui/useOnline";
import { asApiError } from "@/lib/ui/useResource";
import { StopIcon, VideoIcon } from "../icons";
import { Loading } from "../Loading";
import { Notice } from "../Notice";
import { bigCircle } from "../record/Stage";
import { MAX_BYTES } from "./camera";
import { RING } from "./colours";
import { RoundVideo } from "./RoundVideo";
import { useCamera } from "./useCamera";

type Props = {
  /** The colour of the person recording. */
  colour: VoiceColour;
  /** Someone in the family listens in another language, so the video will be dubbed. */
  isDubbed: boolean;
  onSent: (wish: Wish) => void;
};

export function MakeWish({ colour, isDubbed, onSent }: Props) {
  const { state, take, problem, elapsedMs, open, record, stop, reset, show } = useCamera();
  const [sending, setSending] = useState(false);
  const [sendProblem, setSendProblem] = useState("");
  const [sent, setSent] = useState(false);
  const online = useOnline();
  const tooLarge = take !== null && take.blob.size > MAX_BYTES;

  async function send() {
    if (!take) return;
    setSending(true);
    setSendProblem("");
    try {
      const { wish } = await sendWish(take.blob, take.durationMs);
      reset();
      setSent(true);
      onSent(wish);
    } catch (error) {
      setSendProblem(asApiError(error).message);
    } finally {
      setSending(false);
    }
  }

  function start() {
    setSent(false);
    setSendProblem("");
    open();
  }

  const secondsLeft = Math.max(0, Math.ceil((MAX_WISH_MS - elapsedMs) / 1_000));

  return (
    <section aria-label="Make a video wish" className="space-y-4">
      {state === "off" ? (
        <>
          {sent ? <Notice>Sent to the family.</Notice> : null}
          <button type="button" className={`${bigCircle} mx-auto [--d:14rem] ${colour}`} onClick={start}>
            <VideoIcon className="size-16" />
            Make a wish
          </button>
        </>
      ) : null}

      {state === "opening" ? <Loading>Opening your camera. Say yes if your phone asks.</Loading> : null}

      {state === "preview" || state === "recording" ? (
        <>
          <div className="relative mx-auto aspect-square w-full max-w-80">
            <video
              ref={show}
              autoPlay
              muted
              playsInline
              aria-label="Your camera"
              className="absolute inset-[6%] size-[88%] -scale-x-100 rounded-full bg-line object-cover"
            />
            <svg aria-hidden viewBox="0 0 100 100" className="pointer-events-none absolute inset-0 -rotate-90">
              <circle cx="50" cy="50" r="47" fill="none" strokeWidth="5" className="stroke-line" />
              <circle
                cx="50"
                cy="50"
                r="47"
                fill="none"
                strokeWidth="5"
                pathLength="1"
                strokeDasharray="1"
                strokeDashoffset={state === "recording" ? 1 - Math.min(1, elapsedMs / MAX_WISH_MS) : 1}
                className={RING[colour].stroke}
              />
            </svg>
          </div>
          {state === "recording" ? (
            <>
              <p className="text-center font-display text-2xl font-bold">{secondsLeft} seconds left</p>
              <button type="button" className={`${keyButton} min-h-20! w-full text-2xl!`} onClick={stop}>
                <StopIcon className="size-8" />
                Stop
              </button>
            </>
          ) : (
            <>
              <p className="text-center">Say your wish in your own language. You have 15 seconds.</p>
              <button type="button" className={`${keyButton} min-h-20! w-full text-2xl!`} onClick={record}>
                Start
              </button>
              <button type="button" className={`${textLink} w-full justify-center`} onClick={reset}>
                Cancel
              </button>
            </>
          )}
        </>
      ) : null}

      {state === "recorded" && take ? (
        <>
          <RoundVideo src={take.url} colour={colour} label="your video" />
          <p>
            {isDubbed
              ? "When you send it, your video goes to Sarvam to be dubbed into your family's languages. The dubbed voice is made by AI. It is not a copy of your voice."
              : "Everyone in your family listens in your language, so your video is not dubbed."}
          </p>
          {tooLarge ? (
            <Notice tone="problem">This video is too large to send. Please try again with a shorter one.</Notice>
          ) : null}
          {!online ? <Notice>You are offline. Your video stays on this page. Send it when you are back.</Notice> : null}
          {sendProblem ? <Notice tone="problem">{sendProblem}</Notice> : null}
          <button type="button" className={`${keyButton} w-full`} disabled={sending || tooLarge || !online} onClick={send}>
            {sending ? "Sending" : "Send to the family"}
          </button>
          <button type="button" className={`${quietButton} w-full`} disabled={sending} onClick={start}>
            Try again
          </button>
        </>
      ) : null}

      {problem ? <Notice tone="problem">{problem}</Notice> : null}
    </section>
  );
}
