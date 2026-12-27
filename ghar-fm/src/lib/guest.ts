/**
 * A link for someone who will never sign up. It holds who they are and the family's code, all behind the #, which
 * browsers never send to a server. Whoever opens it is that person, on any phone, with nothing to type.
 */
import { fromBase64, fromText, toBase64, toText } from "./bytes";
import type { FaceId } from "./family";
import { LANG_CODES, type Gender, type Lang } from "./languages";
import { SITE } from "./site";
import { readCode } from "./vault";

export type Guest = { /** Null in the demo. */ code: string | null; id: string; name: string; lang: Lang; gender: Gender; face: FaceId; /** Who sent the link. */ from: string; fromFace: FaceId };
export const SAMPLE_GUEST: Guest = { code: null, id: "sample-guest", name: "Dadi", lang: "hi-IN", gender: "female", face: "dadi", from: "Meera", fromFace: "meera" };
const FACES: FaceId[] = ["dadi", "kavin", "rupa", "ravi", "meera"];

export const linkOf = ({ code, id, name, lang, gender, face, from, fromFace }: Guest) =>
  `${SITE}/bolo#${toBase64(fromText(JSON.stringify([code ?? "", id, name, lang, gender, face, from, fromFace]))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}`;

/** Null for anything that is not such a link, or one that lost letters on the way. */
export function readLink(hash: string): Guest | null {
  try {
    const packed = hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/");
    if (!packed) return null;
    const all = JSON.parse(toText(fromBase64(packed + "=".repeat((4 - (packed.length % 4)) % 4)))) as unknown[];
    if (!Array.isArray(all) || all.length !== 8 || !all.every((part) => typeof part === "string")) return null;
    const [typed, id, name, lang, gender, face, from, fromFace] = all as string[], code = typed ? readCode(typed!) : null;
    if ((typed && !code) || !/^[\w-]{8,40}$/.test(id!) || !name!.trim() || !LANG_CODES.includes(lang as Lang) || !FACES.includes(face as FaceId) || !FACES.includes(fromFace as FaceId)) return null;
    return { code, id: id!, name: name!.trim().slice(0, 24), lang: lang as Lang, gender: gender === "male" ? "male" : "female", face: face as FaceId, from: from!.trim().slice(0, 24), fromFace: fromFace as FaceId };
  } catch { return null; }
}
