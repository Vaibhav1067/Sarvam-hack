import "server-only";
import { db, unwrap } from "./client";

/** When each member was last rung by someone in the family, looking back to "since". */
export async function lastTalks(familyId: string, since: Date): Promise<Map<string, number>> {
  const rows = unwrap(await db().from("family_talks").select("called_member_id, created_at")
    .eq("family_id", familyId).gte("created_at", since.toISOString())
    .order("created_at").returns<{ called_member_id: string; created_at: string }[]>());
  // Later rows replace earlier ones.
  return new Map(rows.map((row) => [row.called_member_id, Date.parse(row.created_at)]));
}

/** Two taps on Call within this long are one talk. */
const SAME_TALK_SECONDS = 10 * 60;
const WEEK_MS = 7 * 24 * 60 * 60 * 1_000;

export async function recordTalk(
  familyId: string, callerId: string, calledId: string, episodeId: string | null,
): Promise<void> {
  unwrap(await db().rpc("record_talk", {
    p_family: familyId, p_caller: callerId, p_called: calledId, p_episode: episodeId,
    p_window_seconds: SAME_TALK_SECONDS,
  }));
}

export async function talksThisWeek(familyId: string): Promise<number> {
  const rows = unwrap(await db().from("family_talks").select("id").eq("family_id", familyId)
    .gte("created_at", new Date(Date.now() - WEEK_MS).toISOString()).returns<{ id: string }[]>());
  return rows.length;
}

/** Whether this episode is one of the family's own. */
export async function isFamilyEpisode(episodeId: string, familyId: string): Promise<boolean> {
  return unwrap(await db().from("episodes").select("id").eq("id", episodeId).eq("family_id", familyId)
    .maybeSingle<{ id: string }>()) !== null;
}
