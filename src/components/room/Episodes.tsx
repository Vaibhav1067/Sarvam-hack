import Link from "next/link";
import type { EpisodeSummary } from "@/lib/contract";
import { day } from "@/lib/ui/format";
import { keyButton } from "@/lib/ui/styles";
import { PlayIcon } from "../icons";

const unfinished = (episode: EpisodeSummary) => episode.status !== "ready";
const titleOf = (episode: EpisodeSummary) => episode.title ?? "A new show";

/** The newest show, ready to be switched on. */
export function LatestEpisode({ episode }: { episode: EpisodeSummary }) {
  return (
    <section aria-labelledby="latest-heading" className="on-teak rounded-t-[2.5rem] rounded-b-xl border-4 border-brass p-5">
      <p className="text-fg-soft">
        {unfinished(episode) ? "Not finished yet" : "Latest episode"}, {day(episode.createdAt)}
      </p>
      <h2 id="latest-heading" className="mt-1 mb-4">
        {titleOf(episode)}
      </h2>
      <Link href={`/episode/${episode.id}`} className={`${keyButton} w-full`}>
        <PlayIcon />
        {unfinished(episode) ? "Finish this episode" : "Listen now"}
      </Link>
    </section>
  );
}

/** Older shows, printed like a programme listing. */
export function PastEpisodes({ episodes }: { episodes: EpisodeSummary[] }) {
  if (episodes.length === 0) return null;
  return (
    <section aria-labelledby="past-heading">
      <h2 id="past-heading" className="mb-2">
        Past episodes
      </h2>
      <ul>
        {episodes.map((episode) => (
          <li key={episode.id} className="border-t-2 border-line">
            <Link href={`/episode/${episode.id}`} className="flex min-h-16 items-center gap-4 py-2">
              <span className="w-24 shrink-0 text-base text-fg-soft">{day(episode.createdAt)}</span>
              <span className="font-semibold underline underline-offset-4">
                {titleOf(episode)}
                {unfinished(episode) ? " (not finished)" : ""}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
