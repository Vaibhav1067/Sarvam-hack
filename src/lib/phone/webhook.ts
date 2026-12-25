/** What Sarvam posts after a call. Extra fields are ignored, and what we use is checked. */
import { z } from "zod";

/** Read first. Nothing else is looked at until the token is right. */
export const WebhookProof = z.object({
  webhook_config: z.object({ metadata: z.object({ call_id: z.uuid(), token: z.string() }) }),
});

export const WebhookResult = z.object({
  attempt_id: z.string().min(1),
  status: z.enum(["connected", "no_answer", "busy", "failed"]),
  /** Seconds. */
  duration: z.number().nonnegative().nullish(),
  interaction_id: z.string().min(1).nullish(),
  final_agent_variables: z.record(z.string(), z.unknown()).nullish(),
  /** English only. */
  interaction_transcript: z.array(z.object({ role: z.string(), en_text: z.string().nullish() })).nullish(),
});
export type WebhookResult = z.infer<typeof WebhookResult>;
