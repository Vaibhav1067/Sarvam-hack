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
  const needsFamilyCall = saidYes(said?.needs_family_call);
  const agreed = saidYes(said?.share_consent);
  const save = (transcript: string[] | null) => saveCallResult(call.id, {
    ...attempt, status: agreed ? "completed" : "declined", needs_family_call: needsFamilyCall, transcript,
  });
  // Without a clear yes, no word of theirs is fetched or kept. Words said by someone who
  // needs their family are not stored either, so they can never end up in an episode.
  if (!agreed || needsFamilyCall) return save(null);

  const member = await findMember(call.member_id, call.family_id);
  await save(member && (await makePhoneNote(call, member, result)));
}
