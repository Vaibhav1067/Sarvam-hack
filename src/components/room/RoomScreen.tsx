"use client";

/** The family room: who has spoken this week, and what to do next. */
import Link from "next/link";
import { useCallback, useState } from "react";
import { checkLetter, getCalls, getFamily, getTalks, listEpisodes, listNotes } from "@/lib/api";
import { plural } from "@/lib/ui/format";
import { keyButton, textLink } from "@/lib/ui/styles";
import { usePoll } from "@/lib/ui/usePoll";
import { useResource } from "@/lib/ui/useResource";
import { recordedThisWeek } from "@/lib/ui/week";
import { FamilyProblem } from "../FamilyProblem";
import { MicIcon } from "../icons";
import { Loading } from "../Loading";
import { Notice } from "../Notice";
import { WishesLink } from "../wishes/WishesLink";
import { AddMember } from "./AddMember";
import { Alerts } from "./Alerts";
import { LatestEpisode, PastEpisodes } from "./Episodes";
import { FamilyCircles } from "./FamilyCircles";
import { FamilyList } from "./FamilyList";
import { Invite } from "./Invite";
import { MakeEpisode } from "./MakeEpisode";
import { NoteList } from "./NoteList";

export function RoomScreen() {
  const family = useResource(getFamily);
  const notes = useResource(listNotes);
  const episodes = useResource(listEpisodes);
  const talks = useResource(getTalks);
  const calls = useResource(getCalls);
  const [now] = useState(() => Date.now());

  const list = notes.data?.notes ?? [];
  const writing = list.some((note) => note.status === "uploaded" || note.status === "transcribing");
  const calling = calls.data?.calls.some((call) => call.status === "placing" || call.status === "ringing") ?? false;
  usePoll(writing || calling, notes.reload);
  usePoll(calling, calls.reload);

  // Someone may have closed the page while their letter was still being read.
  const beingRead = list.find((note) => note.source === "letter" && note.status === "transcribing")?.id;
  const readOn = useCallback(() => {
    if (beingRead) checkLetter(beingRead).catch(() => {});
  }, [beingRead]);
  usePoll(beingRead !== undefined, readOn);

  if (!family.data) {
    return family.error ? (
      <FamilyProblem error={family.error} retry={family.reload} />
    ) : (
      <Loading>Opening your family room</Loading>
    );
  }

  const { me, family: home } = family.data;
  const [latest, ...past] = episodes.data?.episodes ?? [];
  const failure = notes.error ?? episodes.error;

  return (
    <>
      <Alerts calls={calls.data?.alerts ?? []} notes={list} members={home.members} meId={me.id} />
      <h1 className="mb-5 text-center text-[2rem] md:text-5xl">{home.name}</h1>
      <FamilyCircles members={home.members} meId={me.id} recorded={notes.data ? recordedThisWeek(list, now) : null} />

      <div className="mx-auto mt-6 max-w-md">
        <Link href="/record" className={`${keyButton} min-h-20! w-full px-4! text-[1.375rem]! min-[24rem]:text-2xl!`}>
          <MicIcon className="size-8" />
          Record your voice note
        </Link>
        <div className="flex flex-wrap justify-center gap-x-8">
          <Link href="/letter" className={textLink}>
            Add an old letter
          </Link>
        </div>
      </div>

      <div className="mt-12 grid items-start gap-14 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0 space-y-12">
          {failure ? (
            <Notice
              tone="problem"
              action={
                <button
                  type="button"
                  className={keyButton}
                  onClick={() => {
                    notes.reload();
                    episodes.reload();
                  }}
                >
                  Try again
                </button>
              }
            >
              {failure.message}
            </Notice>
          ) : null}

          {latest ? <LatestEpisode episode={latest} /> : null}
          {episodes.loading && !episodes.data ? <Loading>Looking for your episodes</Loading> : null}
          {notes.data ? <MakeEpisode notes={list} members={home.members} now={now} first={!latest} /> : null}
          {!notes.data && episodes.data && !latest ? (
            <p>No episodes yet. Your first one appears here once two people have recorded.</p>
          ) : null}
          {notes.data ? (
            <NoteList notes={list} members={home.members} me={me} now={now} onChanged={() => {
              notes.reload();
              episodes.reload();
            }} />
          ) : notes.loading ? (
            <Loading>Fetching the voice notes</Loading>
          ) : null}
        </div>

        <div className="min-w-0 space-y-12">
          <section aria-labelledby="family-heading">
            <h2 id="family-heading">The family</h2>
            {talks.data ? (
              <p className="mb-4 text-ink-soft">
                {talks.data.thisWeek === 0
                  ? "No family calls yet this week."
                  : `${plural(talks.data.thisWeek, "family call")} this week.`}
              </p>
            ) : null}
            <FamilyList
              members={home.members}
              me={me}
              recorded={notes.data ? recordedThisWeek(list, now) : null}
              calls={calls.data}
              onCallPlaced={calls.reload}
            />
            <AddMember onAdded={family.set} />
          </section>

          <Invite familyName={home.name} code={home.inviteCode} />

          <WishesLink />

          <section aria-labelledby="stories-heading">
            <h2 id="stories-heading">Old family stories</h2>
            <p className="mt-1">Ask what anyone has said before, such as how Dadi makes her pickle.</p>
            <Link href="/stories" className={textLink}>
              Ask about a story
            </Link>
          </section>

          <PastEpisodes episodes={past} />
        </div>
      </div>
    </>
  );
}
