import "server-only";
import type { Language, Wish, WishStatus } from "../contract";
import { db, unwrap } from "./client";

export type WishRow = {
  id: string; family_id: string; member_id: string; video_path: string; duration_ms: number;
  /** The languages a dub was asked for. */
  languages: Language[];
  job_id: string | null; status: WishStatus; error: string | null;
  claimed_at: string | null; created_at: string;
};
export type DubRow = { wish_id: string; language: Language; video_path: string };

/** A request that died keeps a wish claimed. After this, another one may take over. */
const STALE_CLAIM_MS = 90 * 1_000;

export async function insertWish(row: Omit<WishRow, "job_id" | "error" | "created_at">): Promise<WishRow> {
  return unwrap(await db().from("wishes").insert(row).select().single<WishRow>());
}

export async function updateWish(id: string, change: Partial<WishRow>): Promise<WishRow> {
  return unwrap(await db().from("wishes").update(change).eq("id", id).select().single<WishRow>());
}

/** A wish, only if it belongs to this family. */
export async function findWish(id: string, familyId: string): Promise<WishRow | null> {
  return unwrap(await db().from("wishes").select().eq("id", id).eq("family_id", familyId).maybeSingle<WishRow>());
}

export async function listWishes(familyId: string, max = 30): Promise<WishRow[]> {
  return unwrap(await db().from("wishes").select().eq("family_id", familyId)
    .order("created_at", { ascending: false }).limit(max).returns<WishRow[]>());
}

/**
 * Lets one request at a time look after a wish. Each update is atomic, so of two callers
 * only one gets the row. Null when someone else holds it.
 */
export async function claimWish(id: string): Promise<WishRow | null> {
  const claim = () => db().from("wishes").update({ claimed_at: new Date().toISOString() }).eq("id", id);
  const free = unwrap(await claim().is("claimed_at", null).select().maybeSingle<WishRow>());
  if (free) return free;
  const stale = new Date(Date.now() - STALE_CLAIM_MS).toISOString();
  return unwrap(await claim().lt("claimed_at", stale).select().maybeSingle<WishRow>());
}

export async function releaseWish(id: string): Promise<void> {
  unwrap(await db().from("wishes").update({ claimed_at: null }).eq("id", id));
}

export async function deleteWishRow(id: string, familyId: string): Promise<void> {
  unwrap(await db().from("wishes").delete().eq("id", id).eq("family_id", familyId));
}

export async function dubsOf(wishIds: string[]): Promise<DubRow[]> {
  if (wishIds.length === 0) return [];
  return unwrap(await db().from("wish_dubs").select().in("wish_id", wishIds).returns<DubRow[]>());
}

export async function insertDub(row: DubRow): Promise<void> {
  unwrap(await db().from("wish_dubs").upsert(row, { onConflict: "wish_id,language" }));
}

export const toWish = (row: WishRow, originalUrl: string | null, dubbedUrl: string | null): Wish => ({
  id: row.id,
  memberId: row.member_id,
  status: row.status,
  error: row.status === "failed" ? row.error : null,
  originalUrl,
  dubbedUrl,
  createdAt: new Date(row.created_at).toISOString(),
});
