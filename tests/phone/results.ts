/** Places a story call, then plays the part of Sarvam reporting how it went. */
import { POST as place } from "@/app/api/calls/route";
import { POST as deliverResult } from "@/app/api/webhooks/sarvam/route";
import { CallResponse } from "@/lib/contract";
import { call } from "../helpers/api";
import connected from "./fixtures/webhook-connected.json";
import { phoneFamily } from "./family";
import type { FakeVoice } from "./voice";

type Metadata = { call_id: string; token: string };
export type Payload = Record<string, unknown>;

export async function placedCall(voice: FakeVoice, familyName = "Sharma") {
  const family = await phoneFamily(familyName);
  const response = await call(place, { cookie: family.cookie, body: { memberId: family.asha.id, question: "What did you cook today?" } });
  const callId = CallResponse.parse(await response.json()).call.id;
  const sent = voice.calls().at(-1)!.body as { webhook_config: { metadata: Metadata } };
  return { ...family, callId, metadata: sent.webhook_config.metadata };
}

/** The documented payload of a connected call, with our metadata echoed back. */
export const result = (metadata: Metadata, change: Payload = {}): Payload => ({
  ...connected,
  webhook_config: { ...connected.webhook_config, metadata },
  ...change,
});

export const variables = (change: Payload): Payload => ({
  final_agent_variables: { ...connected.final_agent_variables, ...change },
});

export const deliver = (body: unknown) => call(deliverResult, { body });
