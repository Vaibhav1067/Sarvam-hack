"use client";

import Link from "next/link";
import { getFamily } from "@/lib/api";
import { keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { useResource } from "@/lib/ui/useResource";

export function HomeActions() {
  // Failing quietly is right here: a new visitor is simply not in a family yet.
  const { data } = useResource(getFamily);
  return (
    <div className="flex flex-col gap-4">
      {data ? (
        <Link href="/room" className={keyButton}>
          Go to your family
        </Link>
      ) : null}
      <Link href="/start" className={data ? quietButton : keyButton}>
        Start a family
      </Link>
      <Link href="/join" className={quietButton}>
        Join with a code
      </Link>
      <Link href="/demo" className={`${textLink} justify-center`}>
        Try a demo episode
      </Link>
    </div>
  );
}
