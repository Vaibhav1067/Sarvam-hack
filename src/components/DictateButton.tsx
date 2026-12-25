"use client";

/** Speak instead of typing: tap, say it, tap again. The words are handed to the field. */
import { useEffect, useRef, useState } from "react";
import { dictate } from "@/lib/api";
import type { RecorderError } from "@/lib/recorder/types";
import { useRecorder } from "@/lib/recorder/useRecorder";
import { useOnline } from "@/lib/ui/useOnline";
import { asApiError } from "@/lib/ui/useResource";
import { MicIcon, StopIcon } from "./icons";

const PROBLEMS: Record<RecorderError, string> = {
  denied: "The microphone is blocked. Allow it in your browser, or type instead.",
  no_microphone: "No microphone was found. Please type instead.",
  too_short: "That was very short. Tap and speak for a few seconds.",
  unsupported: "This browser cannot record. Please type instead.",
  failed: "The recording stopped. Tap to try again.",
};
const NOTHING_HEARD = "We did not hear any words. Tap and try again.";
const OFFLINE = "You are offline. Please type instead.";

type Props = { onText: (text: string) => void; label?: string };

export function DictateButton({ onText, label = "Speak instead of typing" }: Props) {
  const { state, error, recording, start, stop, discard } = useRecorder();
  const online = useOnline();
  const [problem, setProblem] = useState("");
  const deliver = useRef(onText);

  useEffect(() => {
    deliver.current = onText;
  }, [onText]);

  useEffect(() => {
    if (!recording) return;
    let current = true;
    dictate(recording).then(
      ({ text }) => {
        if (!current) return;
        if (text) deliver.current(text);
        else setProblem(NOTHING_HEARD);
        discard();
      },
      (cause: unknown) => {
        if (!current) return;
        setProblem(asApiError(cause).message);
        discard();
      },
    );
    return () => {
      current = false;
    };
  }, [recording, discard]);

  const listening = state === "recording";

  function tap() {
    if (listening) return stop();
    setProblem(online ? "" : OFFLINE);
    if (online) void start();
  }

  const wrong = problem || (error ? PROBLEMS[error] : "");
  const doing =
    state === "asking" ? "Tap Allow to use the microphone."
    : listening ? "Listening. Tap to stop."
    : state === "review" ? "Writing it down"
    : label;

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        aria-label={listening ? "Stop speaking" : label}
        disabled={state === "asking" || state === "review"}
        onClick={tap}
        className={`grid size-16 shrink-0 cursor-pointer place-items-center rounded-full text-white disabled:opacity-45 ${
          listening ? "bg-problem" : "bg-ink"
        }`}
      >
        {listening ? <StopIcon className="size-8" /> : <MicIcon className="size-8" />}
      </button>
      {wrong ? (
        <p role="alert" className="font-semibold text-problem">
          {wrong}
        </p>
      ) : (
        <p role="status" className="text-ink-soft">
          {doing}
        </p>
      )}
    </div>
  );
}
