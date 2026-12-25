import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JINGLE_SECONDS } from "@/lib/player/jingle";
import type { FakeGain, FakeSource } from "./fakes/audioContext";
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

describe("EpisodeEngine handing a real voice over to its translation", () => {
  const pair = (seconds: number, endMs: number | null) => [
    { name: "dadi", kind: "original_voice" as const, endMs, seconds },
    { name: "dadi-ta", kind: "translated_voice" as const, seconds: 5 },
  ];
  const automation = (source: FakeSource) => (source.outputs[0] as FakeGain).gain.events;

  it("plays the excerpt up to endMs and fades its last 1.2 seconds", async () => {
    const show = rig(pair(9, 4_000));
    await show.begin();
    const [voice] = show.context.sources;
    expect(voice).toMatchObject({ offset: 0, length: 4 });
    expect(automation(voice!)).toEqual([
      ["set", 1, voice!.startedAt + 2.8],
      ["linear", 0, voice!.startedAt + 4],
    ]);
  });

  it("brings the translation in half a second early, fading in quickly", async () => {
    const show = rig(pair(9, 4_000));
    await show.begin();
    const [voice, translation] = show.context.sources;
    expect(translation!.startedAt).toBeCloseTo(voice!.endsAt - 0.5);
    expect(automation(translation!)).toEqual([
      ["set", 0, translation!.startedAt],
      ["linear", 1, translation!.startedAt + 0.25],
    ]);
    await show.until(() => show.context.playing().length === 2);
    await show.run(0.1);
    expect(show.context.playing()).toEqual(["dadi", "dadi-ta"]);
    expect(show.engine.getSnapshot().index).toBe(1);
  });

  it("plays a voice in the listener's own language in full, with no fade", async () => {
    const show = rig([{ ...pair(9, null)[0]! }, { name: "host", seconds: 3 }]);
    await show.begin();
    const [voice, host] = show.context.sources;
    expect(voice).toMatchObject({ length: 9 });
    expect(automation(voice!)).toEqual([]);
    expect(automation(host!)).toEqual([]);
    expect(host!.startedAt).toBeCloseTo(voice!.endsAt + 0.35);
  });

  it("handles a clip shorter than endMs", async () => {
    const show = rig(pair(2, 4_000));
    await show.begin();
    const [voice, translation] = show.context.sources;
    expect(voice).toMatchObject({ length: 2 });
    expect(translation!.startedAt).toBeCloseTo(voice!.startedAt + 1.5);
    await show.until(() => show.state() === "ended");
  });
});

describe("EpisodeEngine pause and resume", () => {
  it("freezes where it is and carries on from there", async () => {
    const show = rig(three);
    await show.begin();
    await show.run(1);
    show.engine.pause();
    const at = show.engine.getSnapshot().positionMs;
    await show.run(20);
    expect(show.state()).toBe("paused");
    expect(show.context.state).toBe("suspended");
    expect(show.engine.getSnapshot().positionMs).toBe(at);
    expect(vi.getTimerCount()).toBe(0);

    await show.engine.play();
    await show.run(0.2);
    expect(show.state()).toBe("playing");
    expect(show.context.playing()).toEqual(["welcome"]);
    expect(show.context.sources).toHaveLength(2);
    expect(show.engine.getSnapshot().positionMs).toBeGreaterThan(at);
  });

  it("stays paused when the clip it was waiting for arrives", async () => {
    const show = rig(three);
    const release = show.server.hold(show.episode.segments[0]!.audioUrl!);
    await show.engine.play();
    show.engine.pause();
    release();
    await show.run(5);
    expect(show.state()).toBe("paused");
    expect(show.context.playing()).toEqual([]);
    await show.begin();
    expect(show.context.playing()).toEqual(["welcome"]);
  });

  it("ignores pause before anything has started", async () => {
    const show = rig(three);
    show.engine.pause();
    expect(show.state()).toBe("idle");
    expect(show.createContext).not.toHaveBeenCalled();
  });

  it("starts the first part once for a double tap", async () => {
    const show = rig(three);
    await Promise.all([show.engine.play(), show.engine.play()]);
    await show.run(3.5);
    expect(show.createContext).toHaveBeenCalledOnce();
    expect(show.context.sources.filter((source) => source.buffer!.name === "welcome")).toHaveLength(1);
  });
});
