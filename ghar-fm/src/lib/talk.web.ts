/** The same in a browser, with Sarvam's Voice Agents SDK. */
import type { ConversationAgent, InteractionConfig } from "@sarvam/voice-agents-sdk/browser";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSharedValue, withTiming } from "react-native-reanimated";
import { LANGS } from "./languages";
import { pack } from "./mix";
import type { Take } from "./recorder";
import type { Line, Talk } from "./talk";
import { HZ, keepVoice, type Who } from "./turns";

export const canTalk = true;
/** How long the host may take to pick up. */
const RING_MS = 40_000, /** The host breathes between two sentences, and longest before its first question. Only after this is it the person's turn. */ GREETING_MS = 2600, BREATH_MS = 1300, /** Softer than this is an open line, not a voice. */ VOICE = 0.006;
const LOST = "The talk broke off. Check the internet and try again.";

/** The SDK puts our server's answer inside its own error. Only our sentence is shown. */
function reasonOf(error: unknown): string {
  const answer = error instanceof Error ? error.message.match(/\{.*\}/s)?.[0] : null;
  try { return (JSON.parse(answer ?? "") as { message?: string }).message ?? LOST; } catch { return LOST; }
}

export function useTalk(): Talk {
  const [state, setState] = useState<Talk["state"]>("idle"), [who, setWho] = useState<Who>("host"), [lines, setLines] = useState<Line[]>([]);
  const [take, setTake] = useState<Take | null>(null), [problem, setProblem] = useState<string | null>(null), level = useSharedValue(0);
  /** Ends the talk that is on now. Whatever an older one still reports is ignored. */
  const end = useRef<((how: "finish" | "drop" | { problem: string }) => void) | null>(null);
  useEffect(() => () => end.current?.("drop"), []);

  const start = useCallback<Talk["start"]>(async ({ name, lang, question, family }) => {
    if (end.current) return;
    const kept = keepVoice();
    let agent: ConversationAgent | null = null, over = false, mine = false, asked = false, ending = false, quiet: ReturnType<typeof setTimeout> | undefined;
    const ring = setTimeout(() => end.current?.({ problem: LOST }), RING_MS);
    end.current = (how) => {
      if (over) return;
      over = true;
      end.current = null;
      clearTimeout(ring);
      clearTimeout(quiet);
      level.value = withTiming(0, { duration: 250 });
      void agent?.stop().catch(() => {});
      if (how === "drop") return;
      const story = kept.story();
      if (how !== "finish" && !story) { setProblem(how.problem); setState("idle"); return; }
      if (!story) { setState("done"); return; }
      setState("packing");
      // The way a recorded note is made: small enough for a slow connection.
      pack(story, HZ, 48).then((bytes) => { setTake({ bytes, type: "audio/mpeg", secs: story.length / HZ }); setState("done"); }, () => { setProblem(LOST); setState("idle"); });
    };
    const listenNow = (spokeOver = false) => {
      clearTimeout(quiet);
      quiet = undefined;
      if (over) return;
      if (ending) return end.current?.("finish");
      mine = asked = true;
      kept.turn("me", spokeOver);
      setWho("me");
    };
    // Sarvam's line is never closed between two sentences, and nothing says that the host has finished. So we listen to it.
    const hostSounds = () => {
      if (over) return;
      clearTimeout(ring);
      clearTimeout(quiet);
      quiet = setTimeout(listenNow, asked ? BREATH_MS : GREETING_MS);
      mine = false;
      kept.turn("host");
      setWho("host");
      setState("live");
    };
    /** The host hangs up right after its goodbye. That is played to the end first. */
    const hangUp = () => { if (over) return; ending = true; if (!quiet) end.current?.("finish"); };
    setProblem(null); setTake(null); setLines([]); setWho("host"); setState("ringing");

    try {
      // Asked first and from the tap, so that a no can be explained.
      (await navigator.mediaDevices.getUserMedia({ audio: true })).getTracks().forEach((track) => track.stop());
    } catch {
      end.current?.({ problem: "Ghar FM can't use the microphone. Allow it in your settings, then try again." });
      return;
    }
    try {
      const { ConversationAgent, BrowserAudioInterface, InteractionType } = await import("@sarvam/voice-agents-sdk/browser");
      if (over) return;
      const show = (rms: number) => { level.value = withTiming(Math.min(1, rms * 6), { duration: 110 }); };
      const sound = new BrowserAudioInterface(HZ, { outputLevelCallback: ({ rms }) => { if (rms > VOICE) hostSounds(); if (!mine) show(rms); } }), listen = sound.start.bind(sound), close = sound.stop.bind(sound);
      // Everything the microphone hears passes here on its way to Sarvam, so the person's own voice can be kept for the show.
      sound.start = async (send) => {
        await listen(async (bytes, count) => {
          kept.hear(bytes);
          if (mine) { const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let sum = 0; for (let i = 0; i + 1 < bytes.byteLength; i += 2) sum += (view.getInt16(i, true) / 32768) ** 2; show(Math.sqrt((sum * 2) / bytes.byteLength)); }
          await send(bytes, count);
        });
        // The microphone can open after the talk was ended. Then nobody is left to switch it off.
        if (over) await close();
      };
      agent = new ConversationAgent({
        // The key is added by our server. The ids are, too: these only fill the path.
        apiKey: "", baseUrl: "/api/talk/", customHeaders: { "x-ghar-fm": "1", ...(family ? { "x-family": family.id, "x-token": family.token } : {}) },
        config: {
          org_id: "ghar", workspace_id: "fm", app_id: "host", user_identifier: "listener", user_identifier_type: "custom", interaction_type: InteractionType.CALL,
          input_sample_rate: HZ, output_sample_rate: HZ, agent_variables: { user_name: name, question, language: LANGS[lang].name },
          // The SDK does not hand out the type of this list. The names are the same as ours.
          initial_language_name: LANGS[lang].name as InteractionConfig["initial_language_name"],
        },
        audioInterface: sound,
        transcriptCallback: async ({ role, content }) => {
          const line: Line = { who: (role as string) === "user" ? "me" : "host", text: content.trim() };
          if (!over && line.text) setLines((all) => [...all, line]);
        },
        stateCallback: (now) => { if ((now as string) === "error" && !over) end.current?.({ problem: LOST }); },
        // Somebody who speaks over the host is listened to at once.
        eventCallback: async ({ type }) => { if ((type as string) === "server.event.user_interrupt" && !mine) listenNow(true); },
        endCallback: async () => hangUp(),
      });
      await agent.start();
      if (over) { await agent.stop().catch(() => {}); return; }
      await agent.waitForDisconnect();
      hangUp();
    } catch (error) {
      if (!over) end.current?.({ problem: reasonOf(error) });
    }
  }, [level]);

  return { state, who, level, lines, take, problem, start, stop: useCallback(() => end.current?.("finish"), []) };
}
