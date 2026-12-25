/** The rules around a finished recording, kept apart from the screen so they can be tested. */
import type { RecorderError, RecorderState } from "../recorder/types";

type Kept = { blob: Blob; mimeType: string; durationMs: number };
type Store = { save: (recording: Kept) => Promise<void>; clear: () => Promise<void> };

/** A finished recording is never thrown away until the server has it. */
export async function sendKeeping(recording: Kept, upload: () => Promise<unknown>, store: Store): Promise<void> {
  // A phone with no room to keep a copy can still send it.
  await store.save(recording).catch(() => {});
  await upload();
  await store.clear().catch(() => {});
}

export function announcement(state: RecorderState, remainingMs: number): string {
  if (state === "review") return "Recording finished. Listen back, or send it.";
  if (state !== "recording") return "";
  const seconds = Math.ceil(remainingMs / 1000);
  if (seconds <= 5) return "5 seconds left.";
  if (seconds <= 10) return "10 seconds left.";
  if (seconds <= 20) return "20 seconds left.";
  return "Recording. You have 28 seconds.";
}

export const recorderProblems: Record<RecorderError, string> = {
  denied:
    "The microphone is blocked. Tap the icon beside the web address, allow the microphone, then tap record again.",
  no_microphone: "No microphone was found. Connect one, or open Ghar FM on your phone.",
  too_short: "That was very short. Tap record and speak for a few seconds.",
  unsupported: "This browser cannot record. Open Ghar FM in Chrome or Safari.",
  failed: "The recording stopped by itself. Tap record to try again.",
};

export const prompts = [
  "What did you cook today?",
  "Who did you think of this week?",
  "What made you laugh today?",
  "What can you see from your window?",
  "Which song have you been humming?",
  "What would you like to ask someone at home?",
];
