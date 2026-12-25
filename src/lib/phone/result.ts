/** Writes down how a call went. Only the one delivery holding the claim gets here. */
import "server-only";
import { saveCallResult, type CallRow } from "../db/calls";
import type { WebhookResult } from "./webhook";
import { saidYes } from "./words";

export async function saveResult(call: CallRow, result: WebhookResult): Promise<void> {
  const attempt = { attempt_id: call.attempt_id ?? result.attempt_id, interaction_id: result.interaction_id ?? null };
  if (result.status !== "connected") return saveCallResult(call.id, { ...attempt, status: result.status });
  const said = result.final_agent_variables;
  await saveCallResult(call.id, {
    ...attempt,
    needs_family_call: saidYes(said?.needs_family_call),
    status: saidYes(said?.share_consent) ? "completed" : "declined",
  });
}
