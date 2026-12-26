/** Small, dependable helpers for bytes. Hermes, browsers and the server all run this same code. */
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const BACK = new Uint8Array(128);
for (let i = 0; i < 64; i++) BACK[ABC.charCodeAt(i)] = i;

export function toBase64(bytes: Uint8Array): string {
  const parts: string[] = [];
  // In pieces that divide by three, so that padding only ever comes at the end.
  for (let from = 0; from < bytes.length; from += 6144) {
    const end = Math.min(from + 6144, bytes.length);
    let out = "";
    for (let i = from; i < end; i += 3) {
      const n = (bytes[i]! << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
      out += ABC[n >> 18]! + ABC[(n >> 12) & 63]! + (i + 1 < end ? ABC[(n >> 6) & 63]! : "=") + (i + 2 < end ? ABC[n & 63]! : "=");
    }
    parts.push(out);
  }
  return parts.join("");
}

export function fromBase64(text: string): Uint8Array {
  const clean = text.replace(/[^A-Za-z0-9+/]/g, "");
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let at = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const code = (k: number) => BACK[clean.charCodeAt(i + k)] ?? 0;
    const n = (code(0) << 18) | (code(1) << 12) | (code(2) << 6) | code(3);
    if (at < bytes.length) bytes[at++] = n >> 16;
    if (at < bytes.length) bytes[at++] = (n >> 8) & 255;
    if (at < bytes.length) bytes[at++] = n & 255;
  }
  return bytes;
}

export const toHex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
export const toText = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
export const fromText = (text: string) => new TextEncoder().encode(text);
