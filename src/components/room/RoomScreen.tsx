"use client";

/** The family room: who has spoken this week, and what to do next. */
import Link from "next/link";
import { useState } from "react";
import { getCalls, getFamily, getTalks, listEpisodes, listNotes } from "@/lib/api";
import { stationsFor } from "@/lib/ui/dial";
import { plural } from "@/lib/ui/format";
import { keyButton, textLink } from "@/lib/ui/styles";
import { usePoll } from "@/lib/ui/usePoll";
import { useResource } from "@/lib/ui/useResource";
import { recordedThisWeek } from "@/lib/ui/week";
import { FamilyProblem } from "../FamilyProblem";
import { MicIcon } from "../icons";
import { Loading } from "../Loading";
import { Notice } from "../Notice";
import { RadioDial } from "../RadioDial";
import { AddMember } from "./AddMember";
import { Alerts } from "./Alerts";
import { LatestEpisode, PastEpisodes } from "./Episodes";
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
      <Alerts alerts={calls.data?.alerts ?? []} />
      <h1 className="mb-4">{home.name}</h1>
      <RadioDial label="Languages in your family" stations={stationsFor(home.members)} selected={me.language} />

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-2">
        <div className="min-w-0 space-y-10">
          <Link href="/record" className={`${keyButton} min-h-20! w-full text-2xl!`}>
            <MicIcon className="size-8" />
            Record your voice note
          </Link>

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

          {notes.data ? <MakeEpisode notes={list} members={home.members} now={now} /> : null}
          {latest ? <LatestEpisode episode={latest} /> : null}
          {episodes.loading && !episodes.data ? <Loading>Looking for your episodes</Loading> : null}
          {episodes.data && !latest ? (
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

        <div className="min-w-0 space-y-10">
          <section aria-labelledby="family-heading">
            <h2 id="family-heading" className="mb-2">
              The family
            </h2>
            {talks.data ? (
              <p className="mb-3 font-semibold text-ink-soft">
                {talks.data.thisWeek === 0
                  ? "No family calls yet this week."
                  : `${plural(talks.data.thisWeek, "family call")} this week.`}
              </p>
            ) : null}
            <FamilyList
              members={home.members}
              me={me}
              recorded={recordedThisWeek(list, now)}
              calls={calls.data}
              onCallPlaced={calls.reload}
            />
            <AddMember onAdded={family.set} />
          </section>

          <Invite familyName={home.name} code={home.inviteCode} />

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
