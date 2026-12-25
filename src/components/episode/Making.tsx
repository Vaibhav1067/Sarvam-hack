import type { EpisodeProgress } from "@/lib/contract";

/** How far the show has got. The message changes a few times a minute, so it may be spoken. */
export function Making({ progress, quiet = false }: { progress: EpisodeProgress | null; quiet?: boolean }) {
  const total = progress?.total ?? 0;
  const made = progress ? progress.done : 0;
  return (
    <div className={quiet ? "text-base text-fg-soft" : "text-center"}>
      <p role="status" className={quiet ? "" : "font-display text-2xl font-semibold"}>
        {progress?.message ?? "Warming up the radio"}
      </p>
      {total > 0 ? (
        <>
          <progress
            value={made}
            max={total}
            aria-label="Parts of the show that are ready"
            className="mt-2 block h-3 w-full appearance-none overflow-hidden rounded-full bg-teak-raised [&::-moz-progress-bar]:bg-glass [&::-webkit-progress-bar]:bg-teak-raised [&::-webkit-progress-value]:bg-glass"
          />
          <p className="mt-1 text-base text-fg-soft">
            {made} of {total} parts ready
          </p>
        </>
      ) : null}
    </div>
  );
}
