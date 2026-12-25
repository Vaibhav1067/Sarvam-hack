/**
 * The same episode has different parts in each language: a listener hears no translation of
 * their own language. So a position is described by who is speaking, not by a number.
 */
import type { Segment } from "../contract";

/** One name per part, the same in every language: "the second note by Asha", "third host part". */
function partNames(segments: Segment[]): string[] {
  const seen = new Map<string, number>();
  let voice = "";
  return segments.map((segment) => {
    if (segment.kind === "translated_voice") return voice;
    const owner = segment.memberId ?? segment.kind;
    const count = (seen.get(owner) ?? 0) + 1;
    seen.set(owner, count);
    const name = `${owner}#${count}`;
    if (segment.kind === "original_voice") voice = name;
    return name;
  });
}

export function matchPosition(from: Segment[], index: number, to: Segment[]): number {
  const current = from[index];
  const wanted = partNames(from)[index];
  const names = partNames(to);
  const same = to.findIndex((segment, i) => names[i] === wanted && segment.kind === current?.kind);
  if (same >= 0) return same;
  const near = names.indexOf(wanted ?? "");
  if (near >= 0) return near;
  return Math.max(0, Math.min(index, to.length - 1));
}
