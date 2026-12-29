/**
 * Puts a whole show in one MP3, so that it can be sent to people who do not have the app. The browser does all of it:
 * the finished file never passes through our server.
 */
import { Asset } from "expo-asset";
import { fromBase64, toBase64 } from "./bytes";
import type { Voice } from "./family";

/** Enough for speech, and light enough for a slow connection: a minute is about half a megabyte. */
const HZ = 24_000, KBPS = 64, FRAME = 1152, GAP = 0.3;
export type Mixed = { bytes: Uint8Array<ArrayBuffer>; secs: number; /** The same, for the player. */ voice: Voice };

async function bytesOf({ src }: Voice): Promise<ArrayBuffer> {
  if (typeof src === "string") return Uint8Array.from(fromBase64(src)).buffer;
  const asset = src.asset as unknown, at = typeof asset === "string" ? asset : (asset as { uri?: string }).uri ?? Asset.fromModule(src.asset).uri;
  const reply = await fetch(at);
  if (!reply.ok) throw new Error("No connection. Check the internet and try again.");
  return reply.arrayBuffer();
}
/** Everybody about equally loud: a note from a quiet kitchen should not disappear after the host. */
export function level(sound: Float32Array): Float32Array {
  let sum = 0, count = 0, peak = 0;
  for (const s of sound) { const loud = Math.abs(s); if (loud > peak) peak = loud; if (loud > 0.01) { sum += s * s; count++; } }
  if (!count) return sound;
  const gain = Math.min(4, 0.12 / Math.sqrt(sum / count), 0.95 / peak);
  return sound.map((s) => s * gain);
}

/** Sound as one MP3. */
export async function pack(whole: Int16Array, hz: number, kbps: number): Promise<Uint8Array<ArrayBuffer>> {
  const { Mp3Encoder } = await import("@breezystack/lamejs"), encoder = new Mp3Encoder(1, hz, kbps), parts: Uint8Array[] = [];
  for (let i = 0; i < whole.length; i += FRAME) {
    parts.push(Uint8Array.from(encoder.encodeBuffer(whole.subarray(i, i + FRAME))));
    // Lets the screen breathe on a slow phone.
    if (i % (FRAME * 200) === 0) await new Promise((done) => setTimeout(done, 0));
  }
  parts.push(Uint8Array.from(encoder.flush()));
  const bytes = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) { bytes.set(part, at); at += part.length; }
  return bytes;
}

export async function mix(voices: Voice[]): Promise<Mixed> {
  // Opening a sound also brings it to our sample rate. One opener does for all: a phone has little room for eleven.
  const opener = new OfflineAudioContext(1, 1, HZ);
  const sounds = await Promise.all(voices.map(async (voice) => {
    const opened = await opener.decodeAudioData(await bytesOf(voice)), one = new Float32Array(opened.length);
    for (let c = 0; c < opened.numberOfChannels; c++) opened.getChannelData(c).forEach((s, i) => { one[i]! += s / opened.numberOfChannels; });
    return level(one);
  }));
  const gap = Math.round(GAP * HZ), whole = new Int16Array(sounds.reduce((sum, sound) => sum + sound.length + gap, 0));
  let at = 0;
  for (const sound of sounds) { sound.forEach((s, i) => { whole[at + i] = Math.max(-1, Math.min(1, s)) * 32767; }); at += sound.length + gap; }
  const bytes = await pack(whole, HZ, KBPS);
  const secs = whole.length / HZ;
  return { bytes, secs, voice: { text: "", secs, src: toBase64(bytes), type: "audio/mpeg" } };
}
