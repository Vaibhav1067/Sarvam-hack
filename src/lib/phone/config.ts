/** The voice agent settings. A missing one turns its feature off. None is ever shown. */
import "server-only";

export type AgentSettings = {
  apiKey: string;
  orgId: string;
  workspaceId: string;
  appId: string;
  appVersion: number | undefined;
};

export type PhoneSettings = AgentSettings & {
  /** The outbound call API refuses a call without it. */
  appVersion: number;
  connectionId: string;
  agentPhoneNumber: string;
  webhookSecret: string;
  webhookUrl: string;
};

const read = (name: string) => process.env[name]?.trim() || null;

/** A shorter secret could be guessed, so it counts as none. */
export function webhookSecret(): string | null {
  const secret = read("SARVAM_WEBHOOK_SECRET");
  return secret && secret.length >= 32 ? secret : null;
}

/** Enough to talk to the agent in a browser. No phone number is needed for that. */
export function agentSettings(): AgentSettings | null {
  const apiKey = read("SARVAM_VOICE_AGENT_API_KEY");
  const orgId = read("SARVAM_ORG_ID");
  const workspaceId = read("SARVAM_WORKSPACE_ID");
  const appId = read("SARVAM_AGENT_ID");
  if (!apiKey || !orgId || !workspaceId || !appId) return null;
  const version = Number(read("SARVAM_AGENT_VERSION"));
  return { apiKey, orgId, workspaceId, appId, appVersion: Number.isInteger(version) && version > 0 ? version : undefined };
}

/** Everything a real phone call needs, or null. */
export function phoneSettings(): PhoneSettings | null {
  if (read("PHONE_AGENT_ENABLED") !== "true") return null;
  const agent = agentSettings();
  const connectionId = read("SARVAM_CONNECTION_ID");
  const agentPhoneNumber = read("SARVAM_PHONE_NUMBER");
  const secret = webhookSecret();
  const appUrl = read("APP_URL")?.replace(/\/+$/, "");
  // Sarvam must be able to send us the result, or a call would be wasted.
  if (!agent?.appVersion || !connectionId || !agentPhoneNumber || !secret || !appUrl?.startsWith("https://")) return null;
  return {
    ...agent, appVersion: agent.appVersion, connectionId, agentPhoneNumber,
    webhookSecret: secret, webhookUrl: `${appUrl}/api/webhooks/sarvam`,
  };
}
