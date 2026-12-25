import type { Wish } from "@/lib/contract";

/**
 * Every answer brings new signed links for the same files. A video would start again with
 * each one, so the link it already has is kept.
 */
export function keepLinks(shown: Wish[], fresh: Wish[]): Wish[] {
  const before = new Map(shown.map((wish) => [wish.id, wish]));
  return fresh.map((wish) => {
    const old = before.get(wish.id);
    if (!old) return wish;
    return { ...wish, originalUrl: old.originalUrl ?? wish.originalUrl, dubbedUrl: old.dubbedUrl ?? wish.dubbedUrl };
  });
}
