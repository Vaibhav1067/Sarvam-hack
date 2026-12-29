/** The same for a browser, where everything stays in memory. */
import { fromBase64 } from "./bytes";

const made = new Map<string, string>();
export async function clipFile(id: string, base64: string, type: string): Promise<string> {
  let url = made.get(id);
  if (!url) made.set(id, (url = URL.createObjectURL(new Blob([Uint8Array.from(fromBase64(base64))], { type }))));
  return url;
}
export async function readRecording(uri: string, keep = false): Promise<{ bytes: Uint8Array; type: string }> {
  const blob = await (await fetch(uri)).blob();
  if (!keep) URL.revokeObjectURL(uri);
  return { bytes: new Uint8Array(await blob.arrayBuffer()), type: blob.type || "audio/webm" };
}
export function clearClips() {
  made.forEach((url) => URL.revokeObjectURL(url));
  made.clear();
}
