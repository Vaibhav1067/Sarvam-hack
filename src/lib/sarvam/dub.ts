/** Dubbing, from Sarvam's Content Studio: one video in, the same video in other languages out. */
import "server-only";
import { SarvamAIClient, type SarvamAI } from "sarvamai";
import type { Language, VoiceGender } from "../contract";
import { detectVideo, type VideoType } from "../video/detect";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { SarvamError } from "./errors";
import { cost } from "./prices";

/**
 * TO BE FILLED IN: the preset dubbing voices (`voice_id`) from Sarvam's Content Studio.
 * The SDK and its reference do not list them, and they must not be guessed. While one is
 * empty here and in the environment, video wishes report themselves as unavailable.
 * We only ever use a preset voice. A family member's own voice is never cloned.
 */
const PRESET_VOICES: Record<VoiceGender, string> = { female: "", male: "" };

const presetVoice = (gender: VoiceGender): string =>
  process.env[`DUB_VOICE_${gender.toUpperCase()}`]?.trim() || PRESET_VOICES[gender];

/** The one place that reads the switch. Dubbing costs far more than anything else here. */
export function videoWishes(): "off" | "ready" | "incomplete" {
  if (process.env.VIDEO_WISHES_ENABLED?.trim() !== "true") return "off";
  return presetVoice("female") && presetVoice("male") ? "ready" : "incomplete";
}

/** The dubbing service calls Odia "or-IN". Everywhere else it is "od-IN". */
const toDubbing = (language: Language) => (language === "od-IN" ? "or-IN" : language) as SarvamAI.DubbingLanguage;
const fromDubbing = (code: string): string => (code === "or-IN" ? "od-IN" : code);

/** The SDK adds "/dubbing" to Sarvam's own address, but not to one that we give it. */
function dubbing() {
  const base = process.env.SARVAM_BASE_URL?.replace(/\/+$/, "");
  return new SarvamAIClient({
    apiSubscriptionKey: process.env.SARVAM_API_KEY?.trim() ?? "",
    baseUrl: base ? `${base}/dubbing` : undefined,
  }).dubbing;
}

/**
 * The upload and download addresses are signed links to file storage, so our key is never
 * sent to them. Only https is used, or the fake Sarvam's own address when offline.
 */
function signedAddress(raw: string): URL {
  const url = new URL(raw);
  const offline = process.env.SARVAM_BASE_URL;
  if (url.protocol !== "https:" && !(offline && url.origin === new URL(offline).origin)) {
    throw new SarvamError("unavailable");
  }
  return url;
}

const fileRequest = (milliseconds: number): RequestInit => ({
  signal: AbortSignal.timeout(milliseconds), redirect: "error", cache: "no-store",
});

async function upload(address: string, video: Uint8Array<ArrayBuffer>, contentType: string): Promise<void> {
  const response = await fetch(signedAddress(address), {
    ...fileRequest(30_000),
    method: "PUT",
    headers: { "x-ms-blob-type": "BlockBlob", "content-type": contentType },
    body: video,
  });
  if (!response.ok) throw new SarvamError("unavailable", response.status);
}

type Start = {
  video: Uint8Array<ArrayBuffer>;
  contentType: string;
  durationMs: number;
  languages: Language[];
  gender: VoiceGender;
  wishId: string;
  familyId: string;
  /** Told the job's id before the paid work begins, so that it is never lost. */
  onJob: (jobId: string) => Promise<unknown>;
};

/** Creates the job, uploads the video and starts it. Starting is what costs credits. */
export async function startDub(input: Start): Promise<void> {
  const { video, contentType, durationMs, languages, gender, wishId, familyId, onJob } = input;
  await checkCredits();
  const { data } = await callSarvam((_, options) => dubbing().create({
    // Left to Sarvam to hear: people do not always speak the language they listen in.
    src_lang: "auto",
    target_langs: languages.map(toDubbing),
    export_options: ["video"],
    voice_cloning: false,
    voice_id: presetVoice(gender),
    num_speakers: 1,
    register: "modern-colloquial",
    editor_flow: false,
    job_name: `wish-${wishId}`,
  }, options));
  if (!data.upload_url) throw new SarvamError("unavailable");
  await onJob(data.job_id);
  await upload(data.upload_url, video, contentType);
  await callSarvam((_, options) => dubbing().start(data.job_id, options));
  await logUsage("dub", familyId, cost.dub(durationMs / 1_000, languages.length));
}

export type DubCheck = {
  /** Where each finished video can be fetched now, by our language code. */
  ready: Map<Language, string>;
  /** Languages that will never arrive. */
  lost: Set<Language>;
  /** The job itself has failed. */
  failed: boolean;
};

/** A job that says it is completed may still be rendering, so each export is asked about. */
export async function checkDub(jobId: string, languages: Language[]): Promise<DubCheck> {
  const live = await callSarvam((_, options) => dubbing().getLiveStatus(jobId, options));
  const { data } = await callSarvam((_, options) => dubbing().getExportStatus(jobId, { limit: 100 }, options));

  const job = live.data.status;
  const check: DubCheck = { ready: new Map(), lost: new Set(), failed: job === "failed" || job === "deleted" };
  for (const language of languages) {
    const items = data.exports.filter((item) =>
      item.export_type === "video" && fromDubbing(item.target_language) === language);
    const done = items.find((item) => item.status === "completed" && item.download_url);
    if (done?.download_url) check.ready.set(language, done.download_url);
    else if (!items.some((item) => item.status === "in_progress") &&
      (items.some((item) => item.status === "failed") || job === "partial_failure")) check.lost.add(language);
  }
  return check;
}

const MAX_DUB_BYTES = 25 * 1024 * 1024;

/** One finished video, read with a size limit and checked by its first bytes. */
export async function downloadDub(address: string): Promise<{ bytes: Uint8Array; type: VideoType }> {
  const response = await fetch(signedAddress(address), fileRequest(20_000));
  if (!response.ok || !response.body) throw new SarvamError("unavailable", response.status);
  if (Number(response.headers.get("content-length")) > MAX_DUB_BYTES) throw new SarvamError("bad_request");

  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    if (size > MAX_DUB_BYTES) throw new SarvamError("bad_request");
    chunks.push(chunk);
  }
  const bytes = new Uint8Array(Buffer.concat(chunks));
  const type = detectVideo(bytes);
  if (!type) throw new SarvamError("bad_request");
  return { bytes, type };
}
