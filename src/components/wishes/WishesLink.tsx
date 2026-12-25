"use client";

/** The way to the wishes from the family room. Nothing is shown while the feature is off. */
import Link from "next/link";
import { listWishes } from "@/lib/api";
import { textLink } from "@/lib/ui/styles";
import { useResource } from "@/lib/ui/useResource";

export function WishesLink() {
  const wishes = useResource(listWishes);
  // Wishes already sent stay watchable after the feature is switched off.
  if (!wishes.data?.enabled && !wishes.data?.wishes.length) return null;
  return (
    <section aria-labelledby="wishes-heading">
      <h2 id="wishes-heading">Video wishes</h2>
      <p className="mt-1">A short video that everyone can watch in their own language.</p>
      <Link href="/wishes" className={textLink}>
        Watch or make a wish
      </Link>
    </section>
  );
}
