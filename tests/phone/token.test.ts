import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isWebhookToken, webhookToken } from "@/lib/phone/token";

const secret = "a-secret-for-tests-that-is-long-enough-123";
const callId = "6f9619ff-8b86-4d01-b42d-00c04fc964ff";

describe("the token a webhook must bring back", () => {
  it("is an HMAC-SHA256 of the call id, and never the secret itself", () => {
    const token = webhookToken(secret, callId);
    expect(token).toBe(createHmac("sha256", secret).update(callId).digest("hex"));
    expect(token).not.toContain(secret);
  });

  it("is accepted for its own call only", () => {
    const token = webhookToken(secret, callId);
    expect(isWebhookToken(secret, callId, token)).toBe(true);
    expect(isWebhookToken(secret, "another-call", token)).toBe(false);
    expect(isWebhookToken("another-secret-that-is-long-enough-1234", callId, token)).toBe(false);
  });

  it.each(["", "short", "é".repeat(64), "0".repeat(64), "0".repeat(65)])("refuses %j without throwing", (token) => {
    expect(isWebhookToken(secret, callId, token)).toBe(false);
  });
});
