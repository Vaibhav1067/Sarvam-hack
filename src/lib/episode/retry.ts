import "server-only";
import { DatabaseError } from "../db/client";
import {
  findEpisode, findUnfinishedEpisode, listSegments, resetFailedSegments, updateEpisode, type EpisodeRow,
} from "../db/episodes";
import { ApiProblem } from "../server/http";
import { limit } from "../server/limits";

const BUSY = "Another episode is being made. Let it finish, then try this one again.";

/**
 * Opens an episode again for the pieces that failed. What is ready is never paid for
 * again. Counts nothing when there is nothing to do.
 */
export async function retryFailed(episode: EpisodeRow): Promise<EpisodeRow> {
  const isFinished = episode.status === "ready" || episode.status === "failed";
  const segments = await listSegments(episode.id);
  // A finished episode with a piece still pending is left from a retry that died halfway.
  const isNeeded = segments.some((s) => s.status === "failed" || (isFinished && s.status !== "ready"));
  if (!isNeeded) return episode;

  const running = isFinished ? await findUnfinishedEpisode(episode.family_id) : null;
  // It can be this very episode, when another device has just reopened it.
  if (running && running.id !== episode.id) throw new ApiProblem("conflict", BUSY);
  await limit("retryByFamily", episode.family_id);

  // Pieces first: while the episode still looks finished, nobody else touches them.
  await resetFailedSegments(episode.id);
  if (isFinished) {
    try {
      await updateEpisode(episode.id, episode.status, { status: "voicing" });
    } catch (error) {
      if (error instanceof DatabaseError && error.isDuplicate) throw new ApiProblem("conflict", BUSY);
      throw error;
    }
  }
  return (await findEpisode(episode.id, episode.family_id)) ?? episode;
}
