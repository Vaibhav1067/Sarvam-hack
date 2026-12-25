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
