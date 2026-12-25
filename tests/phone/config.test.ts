import { beforeEach, describe, expect, it, vi } from "vitest";
import { agentSettings, phoneSettings, webhookSecret } from "@/lib/phone/config";
import { PHONE_ENV, stubPhoneEnv } from "./env";

beforeEach(() => stubPhoneEnv());

describe("settings for phone calls", () => {
  it("is complete when everything is set", () => {
    expect(phoneSettings()).toMatchObject({
      apiKey: "voice-key-for-tests", appVersion: 3, webhookUrl: "https://ghar.test/api/webhooks/sarvam",
    });
  });

  it.each(Object.keys(PHONE_ENV))("is off without %s", (name) => {
    vi.stubEnv(name, "");
    expect(phoneSettings()).toBeNull();
  });

  it.each([
    ["PHONE_AGENT_ENABLED", "yes"],
    ["SARVAM_AGENT_VERSION", "latest"],
    ["SARVAM_AGENT_VERSION", "1.5"],
    ["SARVAM_WEBHOOK_SECRET", "x".repeat(31)],
    ["APP_URL", "http://localhost:3000"],
  ])("is off when %s is %s", (name, value) => {
    vi.stubEnv(name, value);
    expect(phoneSettings()).toBeNull();
  });

  it("does not add a second slash to the webhook address", () => {
    vi.stubEnv("APP_URL", "https://ghar.test/");
    expect(phoneSettings()?.webhookUrl).toBe("https://ghar.test/api/webhooks/sarvam");
  });
});

describe("settings for the browser demo", () => {
  it("needs no phone number, switch or webhook", () => {
    for (const name of ["PHONE_AGENT_ENABLED", "SARVAM_CONNECTION_ID", "SARVAM_PHONE_NUMBER", "SARVAM_WEBHOOK_SECRET", "APP_URL"]) {
      vi.stubEnv(name, "");
    }
    expect(agentSettings()).toMatchObject({ orgId: "org-test", workspaceId: "ws-test", appId: "agent-test", appVersion: 3 });
  });

  it("uses the latest committed version when none is named", () => {
    vi.stubEnv("SARVAM_AGENT_VERSION", "");
    expect(agentSettings()?.appVersion).toBeUndefined();
  });

  it.each(["SARVAM_VOICE_AGENT_API_KEY", "SARVAM_ORG_ID", "SARVAM_WORKSPACE_ID", "SARVAM_AGENT_ID"])(
    "is off without %s", (name) => {
      vi.stubEnv(name, "");
      expect(agentSettings()).toBeNull();
    },
  );
});

describe("the webhook secret", () => {
  it("is only used when it is long enough", () => {
    expect(webhookSecret()).toHaveLength(40);
    vi.stubEnv("SARVAM_WEBHOOK_SECRET", "short");
    expect(webhookSecret()).toBeNull();
  });
});
