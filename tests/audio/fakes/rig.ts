/** An EpisodeEngine wired to the fakes, with a way to let time pass. */
import { vi } from "vitest";
import type { Episode } from "@/lib/contract";
import { EpisodeEngine } from "@/lib/player/engine";
import { asAudioContext, FakeAudioContext } from "./audioContext";
import { fakeServer, makeEpisode, type PartSpec } from "./show";

export type RigPart = PartSpec & { seconds?: number };

export function rig(parts: RigPart[]) {
  const context = new FakeAudioContext();
  const server = fakeServer();
  for (const part of parts) server.seconds.set(part.name, part.seconds ?? 3);
  const episode = makeEpisode(parts);
  const refresh = vi.fn<() => Promise<Episode>>(async () => makeEpisode(parts, {}, 2));
  const createContext = vi.fn(() => asAudioContext(context));
  const engine = new EpisodeEngine({ episode, refresh, createContext, fetch: server.fetch });

  /** Lets both the audio clock and the timers run. */
  async function run(seconds: number) {
    for (let step = 0; step < Math.round(seconds * 20); step++) {
      context.advance(0.05);
      await vi.advanceTimersByTimeAsync(50);
    }
  }

  async function until(done: () => boolean, limit = 30) {
    for (let waited = 0; !done(); waited += 0.05) {
      if (waited > limit) throw new Error(`Still waiting after ${limit} seconds`);
      await run(0.05);
    }
  }

  /** Taps play and waits, past any intro, until a voice can be heard. */
  async function begin() {
    await engine.play();
    await until(() => context.playing().length > 0);
  }

  const state = () => engine.getSnapshot().state;

  return { context, server, episode, refresh, createContext, engine, run, until, begin, state };
}
