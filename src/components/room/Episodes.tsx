import Link from "next/link";
import type { EpisodeSummary } from "@/lib/contract";
import { day } from "@/lib/ui/format";
import { PlayIcon } from "../icons";

const unfinished = (episode: EpisodeSummary) => episode.status !== "ready";
const titleOf = (episode: EpisodeSummary) => episode.title ?? "A new show";

/** The reward: the newest show, under one big yellow circle. Yellow is your language. */
export function LatestEpisode({ episode }: { episode: EpisodeSummary }) {
  return (
    <section aria-labelledby="latest-heading" className="text-center">
      <p className="text-ink-soft">
        {unfinished(episode) ? "Not finished yet" : "Latest episode"}, {day(episode.createdAt)}
      </p>
      <h2 id="latest-heading" className="mt-1 text-[2rem]">
        {titleOf(episode)}
      </h2>
      <div className="relative isolate mt-4 flex justify-center">
        {/* Two voices touching the rim, so the words stay on clean yellow. */}
        <span aria-hidden className="absolute top-6 left-1/2 -z-10 size-24 -translate-x-[9.75rem] rounded-full bg-pink mix-blend-multiply" />
        <span aria-hidden className="absolute bottom-3 left-1/2 -z-10 size-24 translate-x-[3.75rem] rounded-full bg-green mix-blend-multiply" />
        <Link
          href={`/episode/${episode.id}`}
          className="flex size-48 flex-col items-center justify-center rounded-full bg-yours px-4 font-display text-2xl leading-tight font-extrabold mix-blend-multiply active:scale-95"
        >
          <PlayIcon className="size-14" />
          {unfinished(episode) ? "Finish this episode" : "Listen now"}
        </Link>
      </div>
    </section>
  );
}

/** Older shows. */
export function PastEpisodes({ episodes }: { episodes: EpisodeSummary[] }) {
  if (episodes.length === 0) return null;
  return (
    <section aria-labelledby="past-heading">
      <h2 id="past-heading" className="mb-3">
        Past episodes
      </h2>
      <ul className="space-y-2">
        {episodes.map((episode) => (
          <li key={episode.id}>
            <Link href={`/episode/${episode.id}`} className="flex min-h-16 items-center gap-3">
              <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-yours">
                <PlayIcon />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-xl leading-tight font-bold">
                  {titleOf(episode)}
                  {unfinished(episode) ? " (not finished)" : ""}
                </span>
                <span className="block text-[1.0625rem] text-ink-soft">{day(episode.createdAt)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
