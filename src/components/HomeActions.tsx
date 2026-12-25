"use client";

import Link from "next/link";
import { getFamily } from "@/lib/api";
import { keyButton, quietButton, textLink } from "@/lib/ui/styles";
import { useResource } from "@/lib/ui/useResource";
import { PlayIcon } from "./icons";

export function HomeActions() {
  // Failing quietly is right here: a new visitor is simply not in a family yet.
  const { data } = useResource(getFamily);
  return (
    <div className="flex flex-col gap-4">
      <Link href={data ? "/room" : "/start"} className={keyButton}>
        {data ? "Go to your family" : "Start a family"}
      </Link>
      <Link href="/demo" className={quietButton}>
        <PlayIcon />
        Try a demo episode
      </Link>
      {/* Most people arrive from an invite link, which fills in the code for them. */}
      <p className="flex flex-wrap justify-center gap-x-8">
        <Link href="/join" className={textLink}>
          Join with a code
        </Link>
        {data ? (
          <Link href="/start" className={textLink}>
            Start another family
          </Link>
        ) : null}
      </p>
    </div>
  );
}
