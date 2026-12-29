/** Dubbing, from Sarvam's Content Studio: one short video in, the same video in another language out. */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Gender, Lang } from "../lib/languages";
import { ask, Refused } from "./sarvam";
import { secret } from "./secret";

/** Preset voices that dubbing accepts. A family member's own voice is never copied. */
const VOICES: Record<Gender, string> = { female: "shreya", male: "dev" };

/** A job is only shown to the family that started it, and the server remembers nothing, so its name carries the proof. */
const proof = (job: string, family: string) => createHmac("sha256", secret()).update(`wish/${family}/${job}`).digest("hex").slice(0, 40);
const seal = (job: string, family: string) => `${job}.${proof(job, family)}`;
function open(ticket: string, family: string): string {
  const cut = ticket.lastIndexOf("."), job = ticket.slice(0, cut), given = Buffer.from(ticket.slice(cut + 1)), right = Buffer.from(proof(job, family));
  if (cut < 1 || given.length !== right.length || !timingSafeEqual(given, right)) throw new Refused("We don't know that video.", 404);
  return job;
}

/** Creates the job, uploads the video and starts it. Starting is what costs credits: 40 for each minute. */
export async function startDub(video: Uint8Array<ArrayBuffer>, type: string, to: Lang, voice: Gender, family: string): Promise<string> {
  const { data } = await ask<{ data: { job_id: string; upload_url?: string } }>("/dubbing/jobs", {
    src_lang: "auto", target_langs: [to === "od-IN" ? "or-IN" : to], export_options: ["video"], voice_cloning: false, voice_id: VOICES[voice],
    num_speakers: 1, register: "modern-colloquial", editor_flow: false, job_name: "family-wish",
  });
  // The address is a signed link to file storage, so our key is never sent to it.
  if (!data.upload_url?.startsWith("https://")) throw new Refused("Sarvam could not take the video. Please try again.", 502);
  const stored = await fetch(data.upload_url, { method: "PUT", headers: { "x-ms-blob-type": "BlockBlob", "content-type": type }, body: video, redirect: "error", signal: AbortSignal.timeout(30_000) });
  if (!stored.ok) throw new Refused("Sarvam could not take the video. Please try again.", 502);
  await ask(`/dubbing/jobs/${encodeURIComponent(data.job_id)}/start`, {});
  return seal(data.job_id, family);
}

type Export = { export_type: string; status: string; download_url?: string };
/** A job that says it is completed may still be drawing the video, so the export itself is asked about. */
export async function lookAtDub(ticket: string, family: string): Promise<{ state: "working" | "ready" | "failed"; url?: string }> {
  const at = `/dubbing/jobs/${encodeURIComponent(open(ticket, family))}`;
  const [live, { data }] = await Promise.all([ask<{ data: { status: string } }>(`${at}/live-status`), ask<{ data: { exports?: Export[] } }>(`${at}/export-status?limit=100`)]);
  const videos = (data.exports ?? []).filter((one) => one.export_type === "video"), done = videos.find((one) => one.status === "completed" && one.download_url);
  if (done?.download_url?.startsWith("https://")) return { state: "ready", url: done.download_url };
  const lost = ["failed", "deleted", "partial_failure"].includes(live.data.status) || videos.some((one) => one.status === "failed");
  return { state: lost ? "failed" : "working" };
}
