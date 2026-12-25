"use client";

import type { ConversationAgent, InteractionConfig } from "@sarvam/voice-agents-sdk/browser";
import { useEffect, useRef, useState } from "react";
import {
  addLine, callStatus, closeLateMicrophone, DEMO_LANGUAGES, demoVariables, microphoneProblem, startProblem,
  type DemoLanguage, type Line,
} from "@/lib/phone/demo";

type Props = { orgId: string; workspaceId: string; appId: string };

/** How long to wait for the agent before giving up. */
const CONNECT_MS = 20_000;
const LOST = "The call did not connect, or the connection was lost. Please check your internet and try again.";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-ink,#2b1a12)]";
const BUTTON = `min-h-12 rounded-full px-6 py-3 font-semibold ${FOCUS}`;
const PRIMARY = `${BUTTON} bg-[var(--color-accent,#8a3b12)] text-[var(--color-paper,#fff8ee)]`;
const SECONDARY = `${BUTTON} border-2 border-[var(--color-ink,#2b1a12)] disabled:opacity-40`;

export function DemoCall({ orgId, workspaceId, appId }: Props) {
  const [language, setLanguage] = useState<DemoLanguage>("Hindi");
  const [isCalling, setCalling] = useState(false);
  const [agentState, setAgentState] = useState("connecting");
  const [isMuted, setMuted] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [note, setNote] = useState<{ text: string; isProblem: boolean } | null>(null);

  const agent = useRef<ConversationAgent | null>(null);
  /** Goes up whenever a call ends, so that late events from an old call are ignored. */
  const callNumber = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  /** Closes the current call. Safe to call at any time, and more than once. */
  function hangUp() {
    callNumber.current += 1;
    clearTimeout(timer.current);
    const current = agent.current;
    agent.current = null;
    void current?.stop().catch(() => {});
  }

  function finish(problem: string | null) {
    hangUp();
    setCalling(false);
    setNote(problem ? { text: problem, isProblem: true } : { text: "The demo call has ended.", isProblem: false });
  }

  // Leaving the page must free the microphone.
  useEffect(() => () => {
    callNumber.current += 1;
    clearTimeout(timer.current);
    void agent.current?.stop().catch(() => {});
  }, []);

  async function start() {
    const number = ++callNumber.current;
    const isOver = () => callNumber.current !== number;
    setCalling(true);
    setAgentState("connecting");
    setMuted(false);
    setLines([]);
    setNote(null);

    // Asked first, from the tap, so that a refusal can be explained. The SDK would only log it.
    try {
      const microphone = await navigator.mediaDevices.getUserMedia({ audio: true });
      microphone.getTracks().forEach((track) => track.stop());
    } catch (error) {
      if (!isOver()) finish(microphoneProblem(error));
      return;
    }

    try {
      // Loaded on the tap, so the page itself stays small.
      const { ConversationAgent, BrowserAudioInterface, InteractionType } = await import("@sarvam/voice-agents-sdk/browser");
      if (isOver()) return;
      const next = new ConversationAgent({
        // The key is added by our server. It never reaches the browser.
        apiKey: "",
        baseUrl: "/api/voice-demo/",
        config: {
          org_id: orgId,
          workspace_id: workspaceId,
          app_id: appId,
          user_identifier: "ghar-fm-browser-demo",
          user_identifier_type: "custom",
          interaction_type: InteractionType.CALL,
          input_sample_rate: 16000,
          output_sample_rate: 16000,
          agent_variables: demoVariables(language),
          // The SDK types this as an enum it does not export. The names are the same.
          initial_language_name: language as InteractionConfig["initial_language_name"],
        },
        audioInterface: closeLateMicrophone(new BrowserAudioInterface()),
        transcriptCallback: async (message) => {
          if (!isOver()) setLines((all) => addLine(all, message));
        },
        stateCallback: (state) => {
          if (isOver()) return;
          setAgentState(state);
          if (state === "listening" || state === "speaking") clearTimeout(timer.current);
          if (state === "error") finish(LOST);
        },
        endCallback: async () => {
          if (!isOver()) finish(null);
        },
      });
      agent.current = next;
      timer.current = setTimeout(() => !isOver() && finish(LOST), CONNECT_MS);
      await next.start();
      // Ended while it was starting: start() opens the connection anyway, so close it.
      if (isOver()) return void next.stop().catch(() => {});
      await next.waitForDisconnect();
      if (!isOver()) finish(null);
    } catch (error) {
      if (!isOver()) finish(startProblem(error));
    }
  }

  function toggleMute() {
    if (!agent.current) return;
    if (isMuted) agent.current.unmute();
    else agent.current.mute();
    setMuted(!isMuted);
  }

  const isLive = agentState === "listening" || agentState === "speaking";

  return (
    <section aria-label="Demo call" className="flex flex-col gap-4">
      <label className="flex flex-col gap-1 font-medium">
        Language Asha speaks
        <select
          value={language}
          disabled={isCalling}
          onChange={(event) => setLanguage(event.target.value as DemoLanguage)}
          className={`min-h-12 rounded-lg border-2 border-[var(--color-ink,#2b1a12)] bg-[var(--color-paper,#fff8ee)] px-3 ${FOCUS}`}
        >
          {DEMO_LANGUAGES.map((option) => <option key={option.name} value={option.name}>{option.label}</option>)}
        </select>
      </label>

      <div className="flex flex-wrap gap-3">
        {isCalling ? (
          <>
            <button type="button" className={SECONDARY} disabled={!isLive} aria-pressed={isMuted} onClick={toggleMute}>
              {isMuted ? "Unmute" : "Mute"}
            </button>
            <button type="button" className={PRIMARY} onClick={() => finish(null)}>End the call</button>
          </>
        ) : (
          <button type="button" className={PRIMARY} onClick={start}>Start the demo call</button>
        )}
      </div>

      <p role="status" className="font-semibold">{isCalling ? callStatus(agentState, isMuted) : note?.isProblem === false && note.text}</p>
      {note?.isProblem && <p role="alert" className="border-l-4 border-[var(--color-accent,#8a3b12)] pl-3">{note.text}</p>}

      {lines.length > 0 && (
        <ol aria-label="What has been said" aria-live="polite" className="flex flex-col gap-2">
          {lines.map((line, index) => (
            <li key={index}><strong>{line.who}:</strong> {line.text}</li>
          ))}
        </ol>
      )}

      <p className="text-sm text-[var(--color-muted,#6b5a4e)]">
        This is not a real phone call and no number is dialled. Your voice goes to Sarvam to run the conversation. Ghar FM
        adds nothing from this demo to any family or episode.
      </p>
    </section>
  );
}
