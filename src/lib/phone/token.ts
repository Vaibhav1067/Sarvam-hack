/**
 * Sarvam signs nothing when it calls our webhook, so each call carries its own proof: an
 * HMAC of its id. The secret never leaves the server.
 */
import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export const webhookToken = (secret: string, callId: string): string =>
  createHmac("sha256", secret).update(callId).digest("hex");

/** Compared in constant time, so that a wrong guess teaches nothing. */
export function isWebhookToken(secret: string, callId: string, token: string): boolean {
  const expected = Buffer.from(webhookToken(secret, callId));
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}
