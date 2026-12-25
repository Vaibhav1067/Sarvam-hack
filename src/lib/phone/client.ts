/** The two Voice Agents requests the server makes. Errors hold no numbers, names or keys. */
import "server-only";
import { z } from "zod";
import type { AgentSettings, PhoneSettings } from "./config";
import type { AgentLanguageName } from "./languages";

const HOST = "https://apps.sarvam.ai";
const TIMEOUT_MS = 15_000;

/**
 * rejected   Sarvam said no. Nothing happened
 * uncertain  no clear answer. A call may already be on its way
 */
export class VoiceError extends Error {
  constructor(readonly outcome: "rejected" | "uncertain", readonly status?: number) {
    super(outcome === "rejected"
      ? `The voice agent service refused the request (${status}).`
      : "The voice agent service did not answer clearly.");
    this.name = "VoiceError";
  }
}

/** One request, never repeated. Returns the parsed answer. */
export async function askVoice<T extends z.ZodType>(
  settings: AgentSettings, path: string, schema: T, { body, timeoutMs = TIMEOUT_MS }: { body?: unknown; timeoutMs?: number } = {},
): Promise<z.output<T>> {
  let response: Response;
  try {
    response = await fetch(`${HOST}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "X-API-Key": settings.apiKey, ...(body !== undefined && { "content-type": "application/json" }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new VoiceError("uncertain");
  }
  if (!response.ok) {
    // A 408 is a timeout under another name.
    const isRefusal = response.status >= 400 && response.status < 500 && response.status !== 408;
    throw new VoiceError(isRefusal ? "rejected" : "uncertain", response.status);
  }
  const answer = schema.safeParse(await response.json().catch(() => null));
  if (!answer.success) throw new VoiceError("uncertain", response.status);
  return answer.data;
}

type OutboundCall = {
  toPhone: string;
  languageName: AgentLanguageName;
  variables: Record<string, string>;
  /** Sarvam sends this back with the result. */
  metadata: Record<string, string>;
};

/** Makes a phone ring. Never retried, because a second request could ring someone twice. */
export async function placeCall(
  settings: PhoneSettings, { toPhone, languageName, variables, metadata }: OutboundCall, timeoutMs?: number,
): Promise<{ attemptId: string }> {
  const { orgId, workspaceId } = settings;
  const answer = await askVoice(
    settings,
    `/api/outbounds/v1/orgs/${encodeURIComponent(orgId)}/workspaces/${encodeURIComponent(workspaceId)}/outbounds`,
    z.object({ attempt_id: z.string().min(1) }),
    {
      timeoutMs,
      body: {
        app_config: {
          app_id: settings.appId,
          app_version: settings.appVersion,
          connection_config: { connection_id: settings.connectionId, agent_phone_number: settings.agentPhoneNumber },
          agent_variables: variables,
          app_overrides: { initial_language_name: languageName },
        },
        user_config: { user_phone_number: toPhone },
        webhook_config: { url: settings.webhookUrl, metadata },
      },
    },
  );
  return { attemptId: answer.attempt_id };
}

const Transcript = z.object({
  messages: z.array(z.object({
    role: z.string(), content: z.string(), language_name: z.string().nullish(),
  })),
});
export type TranscriptMessage = z.infer<typeof Transcript>["messages"][number];

/** The whole call in the languages it was spoken in. Empty for an unknown id. */
export async function fetchTranscript(settings: AgentSettings, interactionId: string): Promise<TranscriptMessage[]> {
  const path = [settings.orgId, settings.workspaceId, settings.appId].map(encodeURIComponent).join("/");
  const answer = await askVoice(
    settings, `/api/analytics/v1/${path}/transcripts/${encodeURIComponent(interactionId)}`, Transcript,
  );
  return answer.messages;
}
