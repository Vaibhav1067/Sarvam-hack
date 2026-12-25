"use client";

/** Makes the episode if it is not made yet, then plays it. */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { getEpisode, getFamily, type ApiError } from "@/lib/api";
import { LANGUAGES, type Episode, type Language } from "@/lib/contract";
import { memberColours } from "@/lib/ui/circles";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { keyButton } from "@/lib/ui/styles";
import { useAdvance } from "@/lib/ui/useAdvance";
import { asApiError, useResource } from "@/lib/ui/useResource";
import { EpisodePlayer } from "../EpisodePlayer";
import { FamilyProblem } from "../FamilyProblem";
import { Loading } from "../Loading";
import { Notice } from "../Notice";
import { Making } from "./Making";

export function EpisodeScreen({ id, initialLanguage }: { id: string; initialLanguage: Language | null }) {
  const family = useResource(getFamily);
  const [chosen, setChosen] = useState(initialLanguage);
  const listener = chosen ?? family.data?.me.language ?? null;
  const { progress, running, error, finished, run } = useAdvance(id, listener);
  const [shown, setShown] = useState<Episode | null>(null);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [round, setRound] = useState(0);
  const started = useRef(false);
  const ready = listener !== null && (progress?.readyLanguages.includes(listener) ?? false);

  useEffect(() => {
    if (!listener) return;
    let current = true;
    const startOnce = () => {
      if (started.current) return;
      started.current = true;
      run();
    };
    getEpisode(id, listener).then(
      ({ episode }) => {
        if (!current) return;
        setLoadError(null);
        const playable = episode.status === "ready" || ready || finished > 0;
        if (playable && episode.segments.length > 0) {
          // Leave a complete show alone, so that playback is not disturbed.
          setShown((now) =>
            now?.language === episode.language && now.segments.every((part) => part.audioUrl !== null) ? now : episode,
          );
        }
        if (episode.status !== "ready" || episode.segments.some((part) => part.audioUrl === null)) startOnce();
      },
      (failure: unknown) => {
        if (!current) return;
        const problem = asApiError(failure);
        setLoadError(problem);
        // A show that is still being written may not be readable yet.
        if (problem.code !== "not_found") startOnce();
      },
    );
    return () => {
      current = false;
    };
  }, [id, listener, ready, finished, round, run]);

  const language = shown?.language;
  const refresh = useCallback(async () => (await getEpisode(id, language!)).episode, [id, language]);

  function listenIn(next: Language) {
    setChosen(next);
    // So that reopening the page keeps the choice.
    window.history.replaceState(null, "", `?lang=${next}`);
  }

  if (family.error && (!listener || family.error.code === "not_signed_in")) {
    return <FamilyProblem error={family.error} retry={family.reload} />;
  }
  if (!listener) return <Loading>Opening the show</Loading>;

  const carryOn = (
    <button
      type="button"
      className={keyButton}
      onClick={() => {
        setRound((n) => n + 1);
        run();
      }}
    >
      Carry on
    </button>
  );

  if (loadError?.code === "not_found") {
    return (
      <Notice
        tone="problem"
        action={
          <Link href="/room" className={keyButton}>
            Go to your family room
          </Link>
        }
      >
        {loadError.message}
      </Notice>
    );
  }

  const failed = progress?.failed ?? 0;
  const problems = (
    <>
      {error ? (
        <Notice tone="problem" action={carryOn}>
          {error.message}
        </Notice>
      ) : null}
      {!error && loadError && !running ? (
        <Notice tone="problem" action={carryOn}>
          {loadError.message}
        </Notice>
      ) : null}
      {!running && (failed > 0 || progress?.status === "failed") ? (
        <Notice
          title={failed > 0 ? `${failed} ${failed === 1 ? "part" : "parts"} did not come through` : "The show stopped"}
          action={
            <button type="button" className={keyButton} onClick={() => run(true)}>
              Fix the missing parts
            </button>
          }
        >
          Fixing keeps everything that is already made.
        </Notice>
      ) : null}
    </>
  );

  const members = family.data?.family.members;

  // The family is waited for too, so that nobody changes colour after the show appears.
  if (!shown || family.loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-center">Making your show</h1>
        {running || !error ? <Making progress={progress} members={members} listener={listener} /> : null}
        {problems}
        <p className="text-center text-balance text-ink-soft">If you leave, open this page again and it carries on.</p>
      </div>
    );
  }

  const languages = LANGUAGES.filter((one) => shown.languages.includes(one) || one === listener);

  return (
    <div className="space-y-4">
      {listener !== shown.language ? (
        <Notice>
          Getting it ready in {LANGUAGE_INFO[listener].english}. You can keep listening while you wait.
        </Notice>
      ) : null}
      <EpisodePlayer
        episode={shown}
        colours={members && memberColours(members)}
        languages={languages}
        onLanguage={listenIn}
        refresh={refresh}
      />
      {problems}
      {running && progress ? <Making progress={progress} quiet /> : null}
    </div>
  );
}
