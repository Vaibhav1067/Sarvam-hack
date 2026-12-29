/** Turns sound we hold in memory into something the player can open, and a recording into bytes. */
import { File, Paths } from "expo-file-system";
import { fromBase64 } from "./bytes";

/** The player needs a file. It goes in the cache, which clearClips empties each time the app opens. */
export async function clipFile(id: string, base64: string, type: string): Promise<string> {
  const file = new File(Paths.cache, `ghar-${id}.${type.includes("mpeg") ? "mp3" : "m4a"}`);
  if (!file.exists) await file.write(fromBase64(base64));
  return file.uri;
}
/** A recording is deleted once it was read. `keep` is for a sound that came with the app. */
export async function readRecording(uri: string, keep = false): Promise<{ bytes: Uint8Array; type: string }> {
  const file = new File(uri);
  const bytes = await file.bytes();
  if (!keep) file.delete();
  return { bytes, type: "audio/mp4" };
}
export function clearClips() {
  for (const item of Paths.cache.list()) if (item instanceof File && item.name.startsWith("ghar-")) item.delete();
}
