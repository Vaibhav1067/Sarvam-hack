/** Builds small episodes and a pretend audio server, so no test touches the network. */
import type { Episode, Segment, SegmentKind } from "@/lib/contract";
import { vi } from "vitest";

export const url = (name: string, version = 1) => `https://audio.test/${name}?v=${version}`;

export type PartSpec = {
  name: string;
  kind?: SegmentKind;
  text?: string;
  /** False gives the part no audio link at all. */
  audio?: boolean;
  startMs?: number;
  endMs?: number | null;
};

export function makeEpisode(parts: PartSpec[], extra: Partial<Episode> = {}, version = 1): Episode {
  const segments = parts.map(
    (part, position): Segment => ({
      id: `segment-${part.name}`,
      position,
      kind: part.kind ?? "host",
      memberId: null,
      speakerName: part.name,
      audioLanguage: "en-IN",
      text: part.text ?? part.name,
      audioUrl: part.audio === false ? null : url(part.name, version),
      startMs: part.startMs ?? 0,
      endMs: part.endMs ?? null,
    }),
  );
  return {
    id: "episode-1",
    title: "Test show",
    status: "ready",
    language: "en-IN",
    languages: ["en-IN"],
    segments,
    call: null,
    createdAt: "2026-12-25T06:00:00.000Z",
    ...extra,
  };
}

export function fakeServer() {
  /** Clip lengths by name. A link to a missing name answers 404. */
  const seconds = new Map<string, number>();
  const expired = new Set<string>();
  const waiting = new Map<string, Promise<void>>();

  const fetch = vi.fn(async (address: string) => {
    await waiting.get(address);
    const name = new URL(address).pathname.slice(1);
    const length = seconds.get(name);
    const ok = length !== undefined && !expired.has(address);
    const body = new TextEncoder().encode(`${name}|${length === 0 ? "broken" : length}`);
    return { ok, arrayBuffer: async () => body.buffer as ArrayBuffer };
  });

  return {
    seconds,
    expired,
    fetch,
    asked: () => fetch.mock.calls.map(([address]) => new URL(address).pathname.slice(1)),
    /** Holds a link back, like a slow network, until the returned function is called. */
    hold(address: string) {
      let release = () => {};
      waiting.set(address, new Promise<void>((resolve) => (release = resolve)));
      return release;
    },
  };
}
