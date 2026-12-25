import "server-only";
import type { Call, CallStatus } from "../contract";
import { db, unwrap } from "./client";

export type CallRow = {
  id: string; family_id: string; member_id: string; requested_by: string | null;
  attempt_id: string | null; interaction_id: string | null; status: CallStatus;
  /** Only the family member's own words, and only after they agreed to share them. */
  transcript: string[] | null;
  needs_family_call: boolean; created_at: string;
  result_claimed_at: string | null; result_saved_at: string | null;
};

/** The calls made to a member, newest first. */
export async function callsToMember(memberId: string, max = 10): Promise<CallRow[]> {
  return unwrap(await db().from("calls").select().eq("member_id", memberId)
    .order("created_at", { ascending: false }).limit(max).returns<CallRow[]>());
}

export async function listCalls(familyId: string, max = 50): Promise<CallRow[]> {
  return unwrap(await db().from("calls").select().eq("family_id", familyId)
    .order("created_at", { ascending: false }).limit(max).returns<CallRow[]>());
}

/** Calls since "since" in which someone sounded unwell or upset, newest first. */
export async function worryingCalls(familyId: string, since: Date): Promise<CallRow[]> {
  return unwrap(await db().from("calls").select().eq("family_id", familyId).eq("needs_family_call", true)
    .gte("created_at", since.toISOString()).order("created_at", { ascending: false }).returns<CallRow[]>());
}

/**
 * Writes a call down as "placing" before anyone is rung. Null when this member was called
 * in the last gapSeconds, which covers two requests arriving together.
 */
export async function claimCall(
  familyId: string, memberId: string, requestedBy: string, gapSeconds: number,
): Promise<CallRow | null> {
  const claimed = unwrap(await db().rpc("claim_call", {
    p_family: familyId, p_member: memberId, p_requested_by: requestedBy, p_gap_seconds: gapSeconds,
  })) as CallRow[];
  return claimed[0] ?? null;
}

/** Sarvam never accepted the call, so nobody's phone rang. */
export async function markNotPlaced(id: string): Promise<void> {
  unwrap(await db().from("calls").update({ status: "failed" }).eq("id", id));
}

export async function markRinging(id: string, attemptId: string): Promise<CallRow> {
  unwrap(await db().from("calls").update({ attempt_id: attemptId }).eq("id", id));
  // A very quick result may already have arrived. Its status must stay.
  unwrap(await db().from("calls").update({ status: "ringing" }).eq("id", id).eq("status", "placing"));
  return unwrap(await db().from("calls").select().eq("id", id).single<CallRow>());
}

export async function findCallById(id: string): Promise<CallRow | null> {
  return unwrap(await db().from("calls").select().eq("id", id).maybeSingle<CallRow>());
}

/** Takes the call for one delivery of its result. Null when another has it, or it is saved. */
export async function claimCallResult(id: string, staleSeconds: number): Promise<CallRow | null> {
  const claimed = unwrap(await db().rpc("claim_call_result", { p_call: id, p_stale_seconds: staleSeconds })) as CallRow[];
  return claimed[0] ?? null;
}

/** Lets a later delivery try again. */
export async function releaseCallResult(id: string): Promise<void> {
  unwrap(await db().from("calls").update({ result_claimed_at: null }).eq("id", id));
}

export async function saveCallResult(
  id: string,
  change: Pick<CallRow, "status"> & Partial<Pick<CallRow, "attempt_id" | "interaction_id" | "transcript" | "needs_family_call">>,
): Promise<void> {
  unwrap(await db().from("calls").update({ ...change, result_saved_at: new Date().toISOString() }).eq("id", id));
}

export const toCall = (row: CallRow): Call => ({
  id: row.id,
  memberId: row.member_id,
  status: row.status,
  createdAt: new Date(row.created_at).toISOString(),
});
