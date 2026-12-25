/** People who sounded unwell or upset on a story call, and have not been rung since. */
import "server-only";
import type { CallsResponse } from "../contract";
import { worryingCalls } from "../db/calls";
import { listMembers } from "../db/families";
import { lastTalks } from "../db/talks";

const ALERT_DAYS_MS = 3 * 24 * 60 * 60 * 1_000;

export async function familyAlerts(familyId: string): Promise<CallsResponse["alerts"]> {
  const since = new Date(Date.now() - ALERT_DAYS_MS);
  const calls = await worryingCalls(familyId, since);
  if (calls.length === 0) return [];
  const [members, talks] = await Promise.all([listMembers(familyId), lastTalks(familyId, since)]);
  return calls.flatMap((call) => {
    const member = members.find((m) => m.id === call.member_id);
    // "Since" means after the result came in, which is when the call ended.
    const worriedAt = Date.parse(call.result_saved_at ?? call.created_at);
    if (!member || (talks.get(member.id) ?? 0) > worriedAt) return [];
    return [{ callId: call.id, memberId: member.id, name: member.name, phone: member.phone }];
  });
}
