import { vi } from "vitest";

/** Every setting a phone call needs, all invented. */
export const PHONE_ENV = {
  PHONE_AGENT_ENABLED: "true",
  SARVAM_VOICE_AGENT_API_KEY: "voice-key-for-tests",
  SARVAM_ORG_ID: "org-test",
  SARVAM_WORKSPACE_ID: "ws-test",
  SARVAM_AGENT_ID: "agent-test",
  SARVAM_AGENT_VERSION: "3",
  SARVAM_CONNECTION_ID: "connection-test",
  SARVAM_PHONE_NUMBER: "+918000000000",
  SARVAM_WEBHOOK_SECRET: "webhook-secret-for-tests-0123456789abcdef".slice(0, 40),
  APP_URL: "https://ghar.test",
} as const;

export function stubPhoneEnv(change: Record<string, string> = {}): void {
  for (const [name, value] of Object.entries({ ...PHONE_ENV, ...change })) vi.stubEnv(name, value);
}
