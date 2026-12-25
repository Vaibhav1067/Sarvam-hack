/** Writes down how a call went. Only the one delivery holding the claim gets here. */
import "server-only";
import { saveCallResult, type CallRow } from "../db/calls";
import { findMember } from "../db/families";
import { makePhoneNote } from "./note";
import type { WebhookResult } from "./webhook";
import { saidYes } from "./words";

export async function saveResult(call: CallRow, result: WebhookResult): Promise<void> {
  const attempt = { attempt_id: call.attempt_id ?? result.attempt_id, interaction_id: result.interaction_id ?? null };
  if (result.status !== "connected") return saveCallResult(call.id, { ...attempt, status: result.status });

  const said = result.final_agent_variables;
  // Without a clear yes, no word of theirs is fetched or kept.
  if (!saidYes(said?.share_consent)) {
    return saveCallResult(call.id, { ...attempt, status: "declined", needs_family_call: saidYes(said?.needs_family_call) });
  }

  const member = await findMember(call.member_id, call.family_id);
  const words = member && (await makePhoneNote(call, member, result));
  await saveCallResult(call.id, { ...attempt, status: "completed", transcript: words });
}
