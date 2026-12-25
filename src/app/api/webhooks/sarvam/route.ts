/**
 * Sarvam posts here after every call. It signs nothing, so the token we sent with the call
 * is the proof. Answers have no body: nobody is reading them but a machine.
 */
import { claimCallResult, findCallById, releaseCallResult } from "@/lib/db/calls";
import { webhookSecret } from "@/lib/phone/config";
import { saveResult } from "@/lib/phone/result";
import { isWebhookToken } from "@/lib/phone/token";
import { WebhookProof, WebhookResult } from "@/lib/phone/webhook";

export const maxDuration = 60;

/** Longer than a request can live, so a claim this old belongs to one that died. */
const CLAIM_STALE_SECONDS = 120;

const answer = (status: number) => new Response(null, { status });

export async function POST(request: Request): Promise<Response> {
  const body: unknown = await request.json().catch(() => null);
  const secret = webhookSecret();
  const proof = WebhookProof.safeParse(body);
  if (!secret || !proof.success) return answer(401);
  const { call_id: callId, token } = proof.data.webhook_config.metadata;
  if (!isWebhookToken(secret, callId, token)) return answer(401);

  const result = WebhookResult.safeParse(body);
  if (!result.success) return answer(400);

  try {
    const call = await claimCallResult(callId, CLAIM_STALE_SECONDS);
    // No claim means a repeated delivery, unless there is no such call at all.
    if (!call) return answer((await findCallById(callId)) ? 200 : 401);
    try {
      await saveResult(call, result.data);
    } catch (error) {
      await releaseCallResult(call.id);
      throw error;
    }
    return answer(200);
  } catch (error) {
    // The names and messages of our own errors hold no words, numbers or keys.
    const { name, message } = error instanceof Error ? error : { name: "Unknown", message: "" };
    console.error(`Call result not saved: ${name}: ${message}`);
    return answer(500);
  }
}
