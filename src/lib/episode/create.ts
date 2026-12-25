import "server-only";
import { MAX_EPISODE_NOTES, MIN_EPISODE_NOTES, type EpisodeProgress } from "../contract";
import { DatabaseError } from "../db/client";
import {
  addEpisodeNotes, deleteEpisodes, familyNotesByIds, findUnfinishedEpisode, insertEpisode, unusedReadyNotes,
} from "../db/episodes";
import type { MemberRow } from "../db/families";
import { ApiProblem, notFound } from "../server/http";
import { limit } from "../server/limits";
import { progressOf } from "./progress";

type Created = { created: boolean; progress: EpisodeProgress };

const NEEDS = `An episode needs at least ${MIN_EPISODE_NOTES} new voice notes.`;

/** The notes of the new episode: the chosen ones, or the newest that were not used yet. */
async function chooseNotes(familyId: string, chosen?: string[]): Promise<string[]> {
  if (!chosen) {
    const found = await unusedReadyNotes(familyId, MAX_EPISODE_NOTES);
    if (found.length === 0) throw new ApiProblem("conflict", `${NEEDS} Record 2 first, or ask your family to.`);
    if (found.length < MIN_EPISODE_NOTES) throw new ApiProblem("conflict", `${NEEDS} You have 1, so 1 more is needed.`);
    return found.map((note) => note.id);
  }

  const ids = [...new Set(chosen)];
  if (ids.length < MIN_EPISODE_NOTES) throw new ApiProblem("conflict", "Please choose at least 2 different notes.");
  const found = await familyNotesByIds(familyId, ids);
  if (found.length < ids.length) throw notFound("note");
  if (found.some((note) => note.status !== "ready")) {
    throw new ApiProblem("conflict", "One of those notes is not ready yet. Please try again in a minute.");
  }
  return ids;
}

async function alreadyRunning(familyId: string): Promise<Created | null> {
  const episode = await findUnfinishedEpisode(familyId);
  return episode && { created: false, progress: await progressOf(episode, "Your family's episode is already being made") };
}

/**
 * Starts an episode. Nothing is paid for here: the advance route does the work. When the
 * family is already making one, that one is returned and nothing is counted.
 */
export async function createEpisode(me: MemberRow, chosen?: string[]): Promise<Created> {
  const running = await alreadyRunning(me.family_id);
  if (running) return running;
  const noteIds = await chooseNotes(me.family_id, chosen);

  let episode;
  try {
    episode = await insertEpisode(me.family_id);
  } catch (error) {
    if (!(error instanceof DatabaseError && error.isDuplicate)) throw error;
    // Someone else pressed the button at the same moment.
    const theirs = await alreadyRunning(me.family_id);
    if (theirs) return theirs;
    throw new ApiProblem("conflict", "Please press the button once more.");
  }

  try {
    // Counted only by the request that really starts an episode.
    await limit("episodeByFamily", me.family_id);
    await addEpisodeNotes(episode.id, noteIds);
  } catch (error) {
    await deleteEpisodes([episode.id]);
    throw error;
  }
  return { created: true, progress: await progressOf(episode, "Getting your episode ready") };
}
