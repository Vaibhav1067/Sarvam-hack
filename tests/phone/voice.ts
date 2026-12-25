/** A stand-in for apps.sarvam.ai, following the documented shapes. Nothing leaves the test. */
import type { World } from "../helpers/world";

export type VoiceRequest = { method: string; path: string; search: string; apiKey: string | null; body: unknown };
type Override = (request: VoiceRequest, signal: AbortSignal) => Response | undefined | Promise<Response | undefined>;
export type TranscriptMessage = { turn_id: number; role: "assistant" | "user"; content: string; language_name: string | null };

export type FakeVoice = {
  requests: VoiceRequest[];
  /** Replaces the default answers. Return undefined to fall through. */
  override: Override | null;
  /** What the transcript of any call says. */
  messages: TranscriptMessage[];
  calls: () => VoiceRequest[];
  transcripts: () => VoiceRequest[];
};

export const said = (content: string, role: "assistant" | "user" = "user", language_name = "Hindi") =>
  ({ turn_id: 0, role, content, language_name }) satisfies TranscriptMessage;

export function createFakeVoice(world: World): FakeVoice {
  let attempts = 0;
  // A request's abort signal stops working once the request itself is garbage collected,
  // which would leave the timeout test waiting for ever.
  const kept: Request[] = [];
  const voice: FakeVoice = {
    requests: [],
    override: null,
    messages: [],
    calls: () => voice.requests.filter((r) => r.path.endsWith("/outbounds")),
    transcripts: () => voice.requests.filter((r) => r.path.includes("/transcripts/")),
  };
  world.hosts.set("apps.sarvam.ai", async (request) => {
    kept.push(request);
    const url = new URL(request.url);
    const seen: VoiceRequest = {
      method: request.method, path: url.pathname, search: url.search, apiKey: request.headers.get("x-api-key"),
      body: request.method === "POST" ? await request.json() : null,
    };
    voice.requests.push(seen);
    const replaced = await voice.override?.(seen, request.signal);
    if (replaced) return replaced;
    if (seen.path.endsWith("/outbounds")) return Response.json({ attempt_id: `attempt-${++attempts}` });
    if (seen.path.includes("/transcripts/")) {
      const interactionId = decodeURIComponent(seen.path.split("/transcripts/")[1]!);
      return Response.json({ interaction_id: interactionId, messages: voice.messages });
    }
    if (seen.path.endsWith("/url")) {
      return Response.json({ url: "wss://apps.sarvam.ai/ws/signed-for-tests", reference_id: "reference-test" });
    }
    return Response.json({ detail: "Not found" }, { status: 404 });
  });
  return voice;
}
