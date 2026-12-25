import "server-only";
import { createHash } from "node:crypto";
import { db, unwrap } from "../db/client";
import type { Product } from "./prices";

type KeyParts = {
  product: Product;
  /** Family and source, so that results are never shared or deleted across families. */
  scope: string;
  model: string;
  settings: Record<string, string | number | boolean>;
  input: string | Uint8Array;
};

/** A SHA-256 hash of everything that decides the result of a call. */
export function cacheKey({ product, scope, model, settings, input }: KeyParts): string {
  const ordered = Object.entries(settings).sort(([a], [b]) => (a < b ? -1 : 1));
  return createHash("sha256")
    .update(JSON.stringify([product, scope, model, ordered]))
    .update("\0")
    .update(input)
    .digest("hex");
}

export type CacheEntry = { result: unknown; audio_path: string | null };

export async function readCache(key: string): Promise<CacheEntry | null> {
  return unwrap(
    await db().from("ai_cache").select("result, audio_path").eq("key", key).maybeSingle<CacheEntry>(),
  );
}

export async function writeCache(row: {
  key: string; kind: Product; result?: unknown; audio_path?: string;
  family_id: string; note_id?: string; episode_id?: string;
}): Promise<void> {
  // Two callers can finish the same work together. The results are equal, so the first stays.
  unwrap(await db().from("ai_cache").upsert(row, { onConflict: "key", ignoreDuplicates: true }));
}
