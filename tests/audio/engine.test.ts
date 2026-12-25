import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JINGLE_SECONDS } from "@/lib/player/jingle";
import { rig } from "./fakes/rig";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
});
afterEach(() => {
  vi.useRealTimers();
});

const three = [{ name: "welcome" }, { name: "asha" }, { name: "goodbye" }];

describe("EpisodeEngine playing through", () => {
  it("is silent and has downloaded nothing before play", async () => {
    const show = rig(three);
    await show.run(1);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "idle", index: 0, positionMs: 0 });
    expect(show.engine.getSnapshot().segment?.speakerName).toBe("welcome");
    expect(show.createContext).not.toHaveBeenCalled();
    expect(show.server.fetch).not.toHaveBeenCalled();
  });

  it("is loading until the first clip has arrived", async () => {
    const show = rig(three);
    const release = show.server.hold(show.episode.segments[0]!.audioUrl!);
    await show.engine.play();
    await show.run(5);
    expect(show.state()).toBe("loading");
    release();
    await show.run(0.2);
    expect(show.state()).toBe("playing");
    expect(show.context.playing()).toEqual(["welcome"]);
  });

  it("plays every part once, in order, then ends", async () => {
    const show = rig(three);
    await show.begin();
    const heard: string[] = [];
    while (show.state() !== "ended" && heard.length < 500) {
      heard.push(...show.context.playing());
      expect(show.context.playing().length).toBeLessThanOrEqual(1);
      await show.run(0.1);
    }
    expect([...new Set(heard)]).toEqual(["welcome", "asha", "goodbye"]);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "ended", index: 2 });
    expect(show.context.state).toBe("suspended");
    expect(show.server.asked()).toEqual(["welcome", "asha", "goodbye"]);
  });

  it("has the next part scheduled before the current one finishes", async () => {
    const show = rig(three);
    await show.begin();
    expect(show.context.sources.map((source) => source.buffer!.name)).toEqual(["welcome", "asha"]);
    const [first, second] = show.context.sources;
    expect(second!.startedAt - first!.endsAt).toBeCloseTo(0.35);
  });

  it("tells subscribers when the part changes, until they leave", async () => {
    const show = rig(three);
    const listener = vi.fn();
    const leave = show.engine.subscribe(listener);
    await show.begin();
    await show.until(() => show.engine.getSnapshot().index === 1);
    expect(listener).toHaveBeenCalled();
    leave();
    listener.mockClear();
    await show.until(() => show.engine.getSnapshot().index === 2);
    expect(listener).not.toHaveBeenCalled();
  });

  it("reports the time played and the whole length", async () => {
    const show = rig(three);
    await show.begin();
    await show.run(1);
    const early = show.engine.getSnapshot();
    expect(early.positionMs).toBeGreaterThanOrEqual(800);
    expect(early.positionMs).toBeLessThanOrEqual(1_100);
    await show.until(() => show.state() === "ended");
    const end = show.engine.getSnapshot();
    expect(end.durationMs).toBe(9_700);
    expect(end.positionMs).toBe(9_700);
  });

  it("moves the position no more than five times a second", async () => {
    const show = rig([{ name: "long", seconds: 10 }]);
    await show.begin();
    const listener = vi.fn();
    show.engine.subscribe(listener);
    await show.run(2);
    expect(listener.mock.calls.length).toBeGreaterThanOrEqual(8);
    expect(listener.mock.calls.length).toBeLessThanOrEqual(10);
  });
});

describe("EpisodeEngine opening jingle", () => {
  const notes = (show: ReturnType<typeof rig>) => show.context.oscillators.length;

  it("plays the jingle before the first part", async () => {
    const show = rig(three);
    await show.engine.play();
    expect(notes(show)).toBeGreaterThan(0);
    await show.run(2);
    expect(show.context.playing()).toEqual([]);
    await show.run(1);
    expect(show.context.playing()).toEqual(["welcome"]);
    expect(show.context.sources[0]!.startedAt).toBeGreaterThanOrEqual(JINGLE_SECONDS);
    expect(show.engine.getSnapshot().positionMs).toBeLessThan(500);
  });

  it("plays it only once, however often play is tapped or the show is replayed", async () => {
    const show = rig(three);
    await show.begin();
    const once = notes(show);
    await show.engine.play();
    await show.until(() => show.state() === "ended");
    await show.begin();
    expect(notes(show)).toBe(once);
    expect(show.context.playing()).toEqual(["welcome"]);
  });
});
