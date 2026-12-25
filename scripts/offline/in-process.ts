/**
 * What the try-voice and try-episode scripts share. They run our real library code against
 * a database and storage that live only inside the script. Speech, translation and chat
 * go to the real Sarvam, or with --offline to the fake one. Never used in production.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { detectAudio, wavDurationMs, type AudioType } from "../../src/lib/audio/detect";
import { createDatabase } from "./database";
import { createFakeSarvam } from "./fake-sarvam";
import { createFakeSupabase } from "./fake-supabase";

const SUPABASE_HOST = "local.supabase.test";

export const isOffline = process.argv.includes("--offline");

export function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

export async function startInProcess() {
  if (!isOffline && !process.env.SARVAM_API_KEY?.trim()) {
    stop("SARVAM_API_KEY is not set. Put it in .env, or add --offline to try the script with a fake Sarvam.");
  }
  // Set before anything reads them, so that a real database is never touched.
  process.env.SUPABASE_URL = `https://${SUPABASE_HOST}`;
  process.env.SUPABASE_SERVICE_ROLE_KEY = "in-process";
  if (isOffline) {
    process.env.SARVAM_API_KEY = "offline";
    delete process.env.SARVAM_BASE_URL;
    console.log("OFFLINE: a fake Sarvam is answering. Words and audio are made up and nothing is spent.\n");
  }

  const db = await createDatabase();
  const supabase = createFakeSupabase(db);
  const sarvam = createFakeSarvam();
  const network = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const { host } = new URL(input instanceof Request ? input.url : input);
    if (host === SUPABASE_HOST) return supabase.handle(new Request(input, init));
    if (!isOffline) return network(input, init);
    if (host === "api.sarvam.ai") return sarvam.handle(new Request(input, init));
    throw new Error(`Offline, but something tried to reach ${host}`);
  };
  return { db };
}

/** The length in milliseconds, when the file says it. */
export function durationOf(bytes: Uint8Array, extension: string): number | null {
  if (extension === "wav") return Math.round(wavDurationMs(bytes));
  if (extension !== "m4a") return null;
  // The movie header of an MP4 file holds the units per second and the length in them.
  const file = Buffer.from(bytes);
  const at = file.indexOf("mvhd");
  if (at < 0) return null;
  const isLong = file[at + 4] === 1;
  const scaleAt = at + (isLong ? 24 : 16);
  const scale = file.readUInt32BE(scaleAt);
  const length = isLong ? Number(file.readBigUInt64BE(scaleAt + 4)) : file.readUInt32BE(scaleAt + 4);
  return scale > 0 ? Math.round((length / scale) * 1_000) : null;
}

export type Recording = { bytes: Uint8Array; type: AudioType; durationMs: number };

/** Reads a recording given on the command line, relative to where the command was typed. */
export function readRecording(path: string): Recording {
  let bytes: Uint8Array;
  try {
    bytes = new Uint8Array(readFileSync(resolve(process.env.INIT_CWD ?? process.cwd(), path)));
  } catch {
    stop(`Could not read ${path}.`);
  }
  const type = detectAudio(bytes);
  if (!type) stop(`${path} is not audio we can use (webm, m4a, ogg, wav or mp3).`);
  let durationMs = durationOf(bytes, type.extension);
  if (durationMs === null) {
    console.log(`${path} does not say how long it is. Credits are estimated as for 28 seconds.`);
    durationMs = 28_000;
  }
  return { bytes, type, durationMs };
}

/** Saves audio under tmp/, which git ignores, and returns the path. */
export function saveAudio(name: string, bytes: Uint8Array): string {
  const path = `tmp/${name}.${detectAudio(bytes)?.extension ?? "mp3"}`;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, bytes);
  return path;
}

export async function printCredits(db: Awaited<ReturnType<typeof createDatabase>>): Promise<void> {
  const { rows } = await db.query<{ product: string; units: string; credits: string }>(
    "select product, sum(units) as units, sum(estimated_credits) as credits from usage_log group by product order by product",
  );
  console.log("\nEstimated credits (see src/lib/sarvam/prices.ts)");
  for (const row of rows) console.log(`  ${row.product.padEnd(11)} ${Number(row.credits).toFixed(3)}  (${Number(row.units)} units)`);
  console.log(`  ${"total".padEnd(11)} ${rows.reduce((sum, row) => sum + Number(row.credits), 0).toFixed(3)}`);
}
