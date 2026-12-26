/**
 * The family's lock.
 *
 * A family code is 100 random bits made on the first phone. Three things are derived from it:
 *   id     which family this is. Stored by us.
 *   token  proves that a phone belongs to the family. We store only its fingerprint.
 *   key    locks and unlocks everything. It never leaves the family's phones.
 * Knowing the id and the token does not help anyone to find the key.
 */
import { xchacha20poly1305 } from "@noble/ciphers/chacha.js";
import { hkdf } from "@noble/hashes/hkdf.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { fromBase64, fromText, toBase64, toHex, toText } from "./bytes";

/** No I, L, O or U, which are easy to misread. */
const LETTERS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const LENGTH = 20;
const NONCE = 24;

export type Family = { code: string; id: string; token: string; key: Uint8Array };
export type Random = (count: number) => Uint8Array;

/** Twenty letters and digits, in groups of four. */
export function newCode(random: Random): string {
  const letters = Array.from(random(LENGTH), (byte) => LETTERS[byte & 31]!).join("");
  return letters.match(/.{4}/g)!.join("-");
}

/** Accepts small letters, spaces and the usual mix-ups. Null when it cannot be a code. */
export function readCode(typed: string): string | null {
  const letters = typed.toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1").replace(/[^0-9A-Z]/g, "");
  if (letters.length !== LENGTH || [...letters].some((letter) => !LETTERS.includes(letter))) return null;
  return letters.match(/.{4}/g)!.join("-");
}

const uuid = (bytes: Uint8Array) => {
  const b = Uint8Array.from(bytes.subarray(0, 16));
  b[6] = (b[6]! & 0x0f) | 0x40;
  b[8] = (b[8]! & 0x3f) | 0x80;
  return toHex(b).replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
};
export const newId = (random: Random) => uuid(random(16));

export function openFamily(code: string): Family {
  const secret = fromText(code.replace(/-/g, ""));
  const part = (use: string) => hkdf(sha256, secret, fromText("ghar-fm/v1"), fromText(use), 32);
  return { code, id: uuid(part("id")), token: toHex(part("token")), key: part("key") };
}

/** Ties a locked row to its family, its kind and its own id, so that rows cannot be swapped around. */
const label = (family: Family, kind: string, id: string) => fromText(`${family.id}/${kind}/${id}`);

export function lock(family: Family, kind: string, id: string, value: unknown, random: Random): string {
  const nonce = random(NONCE);
  const sealed = xchacha20poly1305(family.key, nonce, label(family, kind, id)).encrypt(fromText(JSON.stringify(value)));
  const out = new Uint8Array(NONCE + sealed.length);
  out.set(nonce);
  out.set(sealed, NONCE);
  return toBase64(out);
}

/** Throws when the key is wrong or a single bit was changed. */
export function unlock<T>(family: Family, kind: string, id: string, body: string): T {
  const bytes = fromBase64(body);
  const opened = xchacha20poly1305(family.key, bytes.subarray(0, NONCE), label(family, kind, id)).decrypt(bytes.subarray(NONCE));
  return JSON.parse(toText(opened)) as T;
}
