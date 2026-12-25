import "server-only";
import { db } from "./client";

const BUCKET = "ghar-audio";
/** Long enough to listen to an episode, short enough that a copied link soon dies. */
const LINK_SECONDS = 15 * 60;

const files = () => db().storage.from(BUCKET);

export async function putAudio(path: string, bytes: Uint8Array, contentType: string): Promise<void> {
  const { error } = await files().upload(path, bytes, { contentType, upsert: true });
  if (error) throw new Error(`Could not store audio: ${error.message}`);
}

export async function getAudio(path: string): Promise<Uint8Array> {
  const { data, error } = await files().download(path);
  if (error || !data) throw new Error("Could not read stored audio.");
  return new Uint8Array(await data.arrayBuffer());
}

/** Signed links by path. A path without a file is left out. */
export async function signAudio(paths: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(paths)];
  if (unique.length === 0) return new Map();
  const { data, error } = await files().createSignedUrls(unique, LINK_SECONDS);
  if (error || !data) throw new Error("Could not make audio links.");
  return new Map(data.flatMap((d) => (d.path && d.signedUrl ? [[d.path, d.signedUrl] as const] : [])));
}

export async function deleteAudio(paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await files().remove([...new Set(paths)]);
  if (error) throw new Error("Could not delete stored audio.");
}
