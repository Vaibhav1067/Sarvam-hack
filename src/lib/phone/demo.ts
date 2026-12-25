/** What the browser demo says. Runs in the browser, so it holds nothing secret. */

/** Invented people. The demo never touches a real family. */
export const DEMO_PEOPLE = { member: "Asha", family: "Sharma", caller: "Kavin" } as const;

export const DEMO_LANGUAGES = [
  { name: "Hindi", label: "हिन्दी (Hindi)", question: "इस हफ़्ते किस बात ने आपको ख़ुश किया?" },
  { name: "English", label: "English", question: "What made you happy this week?" },
  { name: "Tamil", label: "தமிழ் (Tamil)", question: "இந்த வாரம் உங்களை மகிழ்ச்சிப்படுத்திய விஷயம் எது?" },
] as const;

export type DemoLanguage = (typeof DEMO_LANGUAGES)[number]["name"];

export const demoVariables = (language: DemoLanguage): Record<string, string> => ({
  member_name: DEMO_PEOPLE.member,
  family_name: DEMO_PEOPLE.family,
  caller_name: DEMO_PEOPLE.caller,
  question: DEMO_LANGUAGES.find((l) => l.name === language)!.question,
  language,
});

/** One sentence about who is speaking now, from the SDK's agent state. */
export function callStatus(state: string, isMuted: boolean): string {
  if (state === "speaking") return "The agent is speaking";
  if (state !== "listening") return "Connecting. This takes a few seconds";
  return isMuted ? "You are muted. The agent cannot hear you" : "Your turn. The agent is listening";
}

export type Line = { who: "Agent" | "You"; text: string };

export function addLine(lines: Line[], message: { role: string; content: string }): Line[] {
  const text = message.content.trim();
  return text ? [...lines, { who: message.role === "user" ? "You" : "Agent", text }] : lines;
}

const MICROPHONE: Record<string, string> = {
  NotAllowedError: "The microphone is blocked. Please allow the microphone for this site in your browser, then start again.",
  NotFoundError: "There is no microphone on this device. Please plug one in, or try on your phone.",
  NotReadableError: "Another app is using the microphone. Please close it, then start again.",
};

export const microphoneProblem = (error: unknown): string =>
  (error instanceof Error && MICROPHONE[error.name]) ||
  "We could not use the microphone. Please open this page over https in a recent browser, then start again.";

const COULD_NOT_START = "The demo call could not start. Please check your internet and try again.";

/** The SDK puts our server's answer inside its error message. Only our sentence is shown. */
export function startProblem(error: unknown): string {
  const answer = error instanceof Error ? error.message.match(/\{.*\}/s)?.[0] : undefined;
  if (!answer) return COULD_NOT_START;
  try {
    const message = (JSON.parse(answer) as { error?: { message?: unknown } }).error?.message;
    return typeof message === "string" ? message : COULD_NOT_START;
  } catch {
    return COULD_NOT_START;
  }
}

type Audio = { start: (...input: never[]) => Promise<void>; stop: () => Promise<void> };

/**
 * The SDK can finish opening the microphone after the call was ended, which would leave it
 * listening. This switches it off again when that happens.
 */
export function closeLateMicrophone<T extends Audio>(audio: T): T {
  const start = audio.start.bind(audio);
  const stop = audio.stop.bind(audio);
  let isEnded = false;
  audio.stop = async () => {
    isEnded = true;
    await stop();
  };
  audio.start = async (...input) => {
    try {
      await start(...input);
    } finally {
      if (isEnded) await stop();
    }
  };
  return audio;
}
