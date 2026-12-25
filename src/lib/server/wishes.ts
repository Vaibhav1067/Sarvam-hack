/** A video wish: who needs a dub, sending it, fetching it, and removing every trace. */
import "server-only";
import type { Language, Wish } from "../contract";
import type { MemberRow } from "../db/families";
import { deleteAudio, putAudio, signAudio } from "../db/storage";
import {
  claimWish, deleteWishRow, dubsOf, findWish, insertDub, releaseWish, toWish, updateWish, type WishRow,
} from "../db/wishes";
import { checkDub, downloadDub, startDub } from "../sarvam/dub";
import { SarvamError } from "../sarvam/errors";
import { ApiProblem, notFound, toProblem } from "./http";

const MAX_LANGUAGES = 4;
const GIVE_UP_MS = 20 * 60 * 1_000;

const AS_IT_IS = "Everyone can still watch it as it was recorded.";
const NO_DUB = `We could not dub this video. A dub needs clear speech. ${AS_IT_IS}`;
const SOME_DUBS = `Some languages could not be dubbed. ${AS_IT_IS}`;
const TOO_SLOW = `Dubbing took too long, so we stopped waiting. ${AS_IT_IS}`;

export const wishFolder = (familyId: string, wishId: string) => `wishes/${familyId}/${wishId}`;
const dubPath = (wish: WishRow, language: Language) =>
  `${wishFolder(wish.family_id, wish.id)}/${language}.mp4`;

/** The languages of the others that differ from the speaker's, in the order they joined. */
export function dubTargets(speaker: MemberRow, members: MemberRow[]): Language[] {
  const others = members.filter((m) => m.id !== speaker.id && m.language !== speaker.language);
  return [...new Set(others.map((m) => m.language))].slice(0, MAX_LANGUAGES);
}

/** The wishes as this listener sees them, with links that expire. */
export async function wishesFor(rows: WishRow[], listener: Language): Promise<Wish[]> {
  const dubs = (await dubsOf(rows.map((r) => r.id))).filter((d) => d.language === listener);
  const links = await signAudio([...rows.map((r) => r.video_path), ...dubs.map((d) => d.video_path)]);
  return rows.map((row) => {
    const dub = dubs.find((d) => d.wish_id === row.id);
    return toWish(row, links.get(row.video_path) ?? null, (dub && links.get(dub.video_path)) ?? null);
  });
}

/** Never logs words or names: only the kind of error and our code for it. */
const logProblem = (what: string, error: unknown) =>
  console.error(`${what}: ${error instanceof Error ? error.name : "Unknown"}: ${toProblem(error).code}`);

/** Sends a stored, claimed wish to be dubbed. The video stays watchable whatever happens. */
export async function sendToDub(
  wish: WishRow, speaker: MemberRow, video: Uint8Array<ArrayBuffer>, contentType: string,
): Promise<WishRow> {
  try {
    await startDub({
      video, contentType, durationMs: wish.duration_ms, languages: wish.languages,
      gender: speaker.voice_gender, wishId: wish.id, familyId: wish.family_id,
      onJob: (jobId) => updateWish(wish.id, { job_id: jobId }),
    });
    return await updateWish(wish.id, { status: "dubbing", claimed_at: null });
  } catch (error) {
    logProblem("Dub not started", error);
    const isOutOfCredits = error instanceof SarvamError && (error.kind === "daily_limit" || error.kind === "no_credits");
    const message = isOutOfCredits ? `${toProblem(error).message} ${AS_IT_IS}` : NO_DUB;
    return updateWish(wish.id, { status: "failed", error: message, claimed_at: null });
  }
}

/** Stores every export that is ready and returns the languages that are still to come. */
async function collect(wish: WishRow): Promise<{ missing: Language[]; problem: string | null }> {
  const have = new Set((await dubsOf([wish.id])).map((d) => d.language));
  const missing = () => wish.languages.filter((language) => !have.has(language));
  if (!wish.job_id) return { missing: missing(), problem: null };

  const job = await checkDub(wish.job_id, missing());
  await Promise.all([...job.ready].map(async ([language, address]) => {
    try {
      const { bytes, type } = await downloadDub(address);
      const path = dubPath(wish, language);
      await putAudio(path, bytes, type.contentType);
      await insertDub({ wish_id: wish.id, language, video_path: path });
      have.add(language);
    } catch (error) {
      // The next check tries this one again.
      logProblem("Dub not fetched", error);
    }
  }));

  const rest = missing();
  if (job.failed) return { missing: rest, problem: have.size ? SOME_DUBS : NO_DUB };
  const allLost = rest.every((language) => job.lost.has(language));
  return { missing: rest, problem: allLost ? (have.size ? SOME_DUBS : NO_DUB) : null };
}

/** One short look at Sarvam. Safe when two people ask at once, and it never pays again. */
export async function advanceWish(wish: WishRow): Promise<WishRow> {
  if (wish.status === "ready" || wish.status === "failed") return wish;
  const claimed = await claimWish(wish.id);
  if (!claimed) return wish;
  try {
    // Another request may have finished it between our read and our claim.
    if (claimed.status === "ready" || claimed.status === "failed") return claimed;

    const result = await collect(claimed).catch((error: unknown) => {
      logProblem("Dub not checked", error);
      return null;
    });
    if (result && result.missing.length === 0) return await updateWish(wish.id, { status: "ready", error: null });
    if (result?.problem) return await updateWish(wish.id, { status: "failed", error: result.problem });
    if (Date.now() - Date.parse(claimed.created_at) > GIVE_UP_MS) {
      return await updateWish(wish.id, { status: "failed", error: TOO_SLOW });
    }
    return claimed;
  } finally {
    await releaseWish(wish.id);
  }
}

/** Removes the video, every dub and the row. Only the person who made the wish may. */
export async function removeWish(me: MemberRow, wishId: string): Promise<void> {
  const wish = await findWish(wishId, me.family_id);
  if (!wish) throw notFound("video wish");
  if (wish.member_id !== me.id) {
    throw new ApiProblem("conflict", "Only the person who made this wish can delete it.");
  }
  // Holding the claim means that no check can store a dub after the files are gone.
  if (!(await claimWish(wish.id))) {
    throw new ApiProblem("conflict", "This wish is being worked on right now. Please try again in a minute.");
  }
  try {
    // Every language asked for, so a file that was stored without its row goes too.
    await deleteAudio([wish.video_path, ...wish.languages.map((language) => dubPath(wish, language))]);
    await deleteWishRow(wish.id, me.family_id);
  } catch (error) {
    await releaseWish(wish.id);
    throw error;
  }
}
