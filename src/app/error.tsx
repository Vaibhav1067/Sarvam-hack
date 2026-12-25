"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Screen } from "@/components/Screen";
import { keyButton, quietButton } from "@/lib/ui/styles";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Screen surface="teak">
      <div className="space-y-4 text-center">
        <h1>This page stopped working</h1>
        <p className="text-fg-soft">Your recordings and episodes are safe. Try the page again.</p>
        <button type="button" className={`${keyButton} w-full`} onClick={retry}>
          Try again
        </button>
        <Link href="/" className={`${quietButton} w-full`}>
          Go to the front page
        </Link>
      </div>
    </Screen>
  );
}
