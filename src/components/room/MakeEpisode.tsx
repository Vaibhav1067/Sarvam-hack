"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createEpisode } from "@/lib/api";
import type { Member, Note } from "@/lib/contract";
import { quietButton } from "@/lib/ui/styles";
import { asApiError } from "@/lib/ui/useResource";
import { episodeReadiness } from "@/lib/ui/week";
import { Notice } from "../Notice";

type Props = { notes: Note[]; members: Member[]; now: number; first: boolean };

export function MakeEpisode({ notes, members, now, first }: Props) {
  const router = useRouter();
  const [making, setMaking] = useState(false);
  const [failure, setFailure] = useState("");
  const { canMake, message } = episodeReadiness(notes, members, now);

  async function make() {
    setMaking(true);
    setFailure("");
    try {
      const { progress } = await createEpisode();
      router.push(`/episode/${progress.id}`);
    } catch (error) {
      setFailure(asApiError(error).message);
      setMaking(false);
    }
  }

  return (
    <section aria-labelledby="make-heading" className="text-center">
      <h2 id="make-heading">{first ? "Your first episode" : "This week's show"}</h2>
      <p id="make-why" className="mt-1 mb-3 text-balance">
        {message}
      </p>
      <button
        type="button"
        className={`${quietButton} w-full`}
        aria-describedby="make-why"
        disabled={!canMake || making}
        onClick={make}
      >
        {making ? "Starting the show" : "Make this week's episode"}
      </button>
      {failure ? (
        <div className="mt-3">
          <Notice tone="problem">{failure}</Notice>
        </div>
      ) : null}
    </section>
  );
}
