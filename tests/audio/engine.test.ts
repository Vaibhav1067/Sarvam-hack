import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { JINGLE_SECONDS } from "@/lib/player/jingle";
import { FakeAnalyser, type FakeGain, type FakeSource } from "./fakes/audioContext";
import { rig } from "./fakes/rig";
import { makeEpisode, url } from "./fakes/show";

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

describe("EpisodeEngine skipping", () => {
  const long = [
    { name: "welcome", seconds: 6 },
    { name: "asha", seconds: 6 },
    { name: "goodbye", seconds: 6 },
  ];

  it("moves to the next part and silences the old one", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.next();
    await show.run(0.3);
    expect(show.context.playing()).toEqual(["asha"]);
    expect(show.engine.getSnapshot()).toMatchObject({ index: 1, state: "playing" });
  });

  it("ends when skipping past the last part", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.jumpTo(2);
    await show.run(0.3);
    show.engine.next();
    await show.run(0.3);
    expect(show.state()).toBe("ended");
    expect(show.context.playing()).toEqual([]);
    expect(show.engine.getSnapshot().positionMs).toBe(show.engine.getSnapshot().durationMs);
  });

  it("restarts the part when more than two seconds in, and otherwise goes back", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.next();
    await show.run(3);
    show.engine.previous();
    await show.run(0.3);
    expect(show.engine.getSnapshot().index).toBe(1);
    expect(show.context.playing()).toEqual(["asha"]);
    expect(show.context.sources.filter((source) => !source.cut && source.buffer!.name === "asha")).toHaveLength(1);
    show.engine.previous();
    await show.run(0.3);
    expect(show.context.playing()).toEqual(["welcome"]);
    show.engine.previous();
    await show.run(0.3);
    expect(show.engine.getSnapshot().index).toBe(0);
    expect(show.context.playing()).toEqual(["welcome"]);
  });

  it("jumps to any part, keeping to the ones that exist", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.jumpTo(99);
    await show.run(0.3);
    expect(show.context.playing()).toEqual(["goodbye"]);
    show.engine.jumpTo(-3);
    await show.run(0.3);
    expect(show.context.playing()).toEqual(["welcome"]);
  });

  it("plays only the last choice after fast repeated taps", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.next();
    show.engine.next();
    show.engine.previous();
    show.engine.next();
    await show.run(0.5);
    expect(show.context.playing()).toEqual(["goodbye"]);
    expect(show.engine.getSnapshot().index).toBe(2);
  });

  it("never starts a part whose download finished after it was skipped", async () => {
    const show = rig(long);
    const release = show.server.hold(show.episode.segments[0]!.audioUrl!);
    await show.engine.play();
    show.engine.next();
    await show.run(0.5);
    release();
    await show.run(4);
    expect(show.context.sources.map((source) => source.buffer!.name)).not.toContain("welcome");
    expect(show.context.playing()).toEqual(["asha"]);
  });

  it("cuts the jingle off when skipping during it", async () => {
    const show = rig(long);
    await show.engine.play();
    await show.run(0.5);
    show.engine.next();
    await show.run(0.2);
    expect(show.context.oscillators.every((oscillator) => oscillator.stoppedAt! <= show.context.currentTime)).toBe(true);
    expect(show.context.playing()).toEqual(["asha"]);
  });

  it("makes no sound when moving about before play, then starts there", async () => {
    const show = rig(long);
    show.engine.next();
    show.engine.jumpTo(2);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "idle", index: 2 });
    expect(show.createContext).not.toHaveBeenCalled();
    await show.begin();
    expect(show.context.playing()).toEqual(["goodbye"]);
    expect(show.context.oscillators).toHaveLength(0);
  });

  it("stays paused when skipping while paused", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.pause();
    show.engine.next();
    await show.run(1);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "paused", index: 1 });
    expect(show.context.playing()).toEqual([]);
    await show.engine.play();
    await show.run(0.2);
    expect(show.context.playing()).toEqual(["asha"]);
  });

  it("can go back into the show after it has ended", async () => {
    const show = rig(long);
    await show.begin();
    show.engine.jumpTo(2);
    await show.until(() => show.state() === "ended");
    show.engine.next();
    expect(show.state()).toBe("ended");
    show.engine.previous();
    await show.run(0.3);
    expect(show.context.playing()).toEqual(["goodbye"]);
    await show.until(() => show.state() === "ended");
    show.engine.jumpTo(1);
    await show.run(0.3);
    expect(show.state()).toBe("playing");
    expect(show.context.playing()).toEqual(["asha"]);
  });
});

describe("EpisodeEngine parts without sound", () => {
  const tenWords = "one two three four five six seven eight nine ten";

  it("shows a part with no audio link for a reading time, then carries on", async () => {
    const show = rig([{ name: "welcome" }, { name: "note", audio: false, text: tenWords }, { name: "goodbye" }]);
    await show.begin();
    await show.until(() => show.engine.getSnapshot().index === 1);
    expect(show.engine.getSnapshot()).toMatchObject({ isTextOnly: true, state: "playing" });
    await show.run(3.8);
    expect(show.engine.getSnapshot().index).toBe(1);
    expect(show.context.playing()).toEqual([]);
    await show.until(() => show.engine.getSnapshot().index === 2, 2);
    expect(show.context.playing()).toEqual(["goodbye"]);
    expect(show.engine.getSnapshot().isTextOnly).toBe(false);
    expect(show.server.asked()).toEqual(["welcome", "goodbye"]);
  });

  it.each([
    ["cannot be decoded", { name: "bad", seconds: 0 }],
    ["ends before the wanted stretch begins", { name: "bad", seconds: 2, startMs: 5_000 }],
  ])("shows a part as text when its clip %s", async (_, bad) => {
    const show = rig([bad, { name: "goodbye" }]);
    await show.engine.play();
    await show.run(0.2);
    expect(show.engine.getSnapshot()).toMatchObject({ index: 0, isTextOnly: true });
    await show.until(() => show.context.playing().length > 0);
    expect(show.context.playing()).toEqual(["goodbye"]);
  });

  it("reaches the end when the last part is only text", async () => {
    const show = rig([{ name: "welcome" }, { name: "goodbye", audio: false }]);
    await show.begin();
    await show.until(() => show.state() === "ended");
    expect(show.engine.getSnapshot()).toMatchObject({ index: 1, isTextOnly: true });
  });

  it("holds the reading time while paused", async () => {
    const show = rig([{ name: "note", audio: false }, { name: "goodbye" }]);
    await show.engine.play();
    await show.run(3.5);
    show.engine.pause();
    await show.run(30);
    expect(show.engine.getSnapshot()).toMatchObject({ index: 0, state: "paused" });
    await show.engine.play();
    await show.until(() => show.engine.getSnapshot().index === 1);
  });

  it("says a part is text only before it is reached", async () => {
    const show = rig([{ name: "note", audio: false }]);
    expect(show.engine.getSnapshot().isTextOnly).toBe(true);
  });
});

describe("EpisodeEngine with links that have expired", () => {
  const expire = (show: ReturnType<typeof rig>, version: number) =>
    three.forEach((part) => show.server.expired.add(url(part.name, version)));

  it("fetches the episode again once, and carries on with the new link", async () => {
    const show = rig(three);
    expire(show, 1);
    await show.begin();
    expect(show.context.playing()).toEqual(["welcome"]);
    await show.until(() => show.state() === "ended");
    expect(show.refresh).toHaveBeenCalledOnce();
    expect(show.context.sources.map((source) => source.buffer!.name)).toEqual(["welcome", "asha", "goodbye"]);
    expect(show.engine.getSnapshot().segment?.audioUrl).toBe(url("goodbye", 2));
  });

  it("shares one refresh between downloads that fail together", async () => {
    const show = rig(three);
    expire(show, 1);
    let answer = () => {};
    show.refresh.mockImplementation(async () => {
      await new Promise<void>((resolve) => (answer = resolve));
      return makeEpisode(three, {}, 2);
    });
    await show.engine.play();
    await show.run(0.2);
    expect(show.server.asked()).toEqual(["welcome", "asha"]);
    expect(show.refresh).toHaveBeenCalledOnce();
    answer();
    await show.run(0.2);
    expect(show.server.asked()).toEqual(["welcome", "asha", "welcome", "asha"]);
    expect(show.state()).toBe("playing");
  });

  it("refreshes again if the new links expire later", async () => {
    const show = rig(three);
    expire(show, 1);
    await show.begin();
    show.server.expired.add(url("goodbye", 2));
    show.refresh.mockResolvedValue(makeEpisode(three, {}, 3));
    await show.until(() => show.state() === "ended");
    expect(show.refresh).toHaveBeenCalledTimes(2);
    expect(show.context.sources.map((source) => source.buffer!.name)).toContain("goodbye");
  });

  it.each([
    ["the new link fails too", async () => makeEpisode(three, {}, 1)],
    ["the refresh itself fails", async () => Promise.reject(new Error("offline"))],
  ])("shows the words when %s", async (_, refresh) => {
    const show = rig(three);
    show.server.expired.add(url("welcome", 1));
    show.refresh.mockImplementation(refresh);
    await show.engine.play();
    await show.run(0.2);
    expect(show.engine.getSnapshot()).toMatchObject({ index: 0, isTextOnly: true, state: "playing" });
    expect(show.refresh).toHaveBeenCalledOnce();
    await show.until(() => show.context.playing().length > 0);
    expect(show.context.playing()).toEqual(["asha"]);
  });

  it("gives up on a part once, even when it failed while still being preloaded", async () => {
    const show = rig(three);
    show.server.expired.add(url("asha", 1));
    show.server.expired.add(url("asha", 2));
    const release = show.server.hold(url("welcome", 1));
    await show.engine.play();
    await show.run(0.2);
    release();
    await show.run(0.2);
    expect(show.refresh).toHaveBeenCalledOnce();
    expect(show.server.asked().filter((name) => name === "asha")).toHaveLength(2);
    await show.until(() => show.engine.getSnapshot().index === 1);
    expect(show.engine.getSnapshot().isTextOnly).toBe(true);
  });

  it("tries a failed download again on the next visit", async () => {
    const show = rig(three);
    // The first part and the one preloaded beside it.
    show.server.fetch.mockRejectedValueOnce(new TypeError("network"));
    show.server.fetch.mockRejectedValueOnce(new TypeError("network"));
    show.refresh.mockRejectedValue(new Error("offline"));
    await show.engine.play();
    await show.run(0.2);
    expect(show.engine.getSnapshot().isTextOnly).toBe(true);
    show.engine.jumpTo(0);
    await show.run(0.2);
    expect(show.engine.getSnapshot().isTextOnly).toBe(false);
    expect(show.context.playing()).toEqual(["welcome"]);
  });

  it("ignores a refreshed episode in another language", async () => {
    const show = rig(three);
    show.server.expired.add(url("welcome", 1));
    show.refresh.mockResolvedValue(makeEpisode(three, { language: "ta-IN" }, 2));
    await show.engine.play();
    await show.run(0.2);
    expect(show.engine.getSnapshot()).toMatchObject({ index: 0, isTextOnly: true });
    expect(show.engine.getSnapshot().segment?.audioUrl).toBe(url("welcome", 1));
  });
});

describe("EpisodeEngine when the phone takes the speaker", () => {
  async function playing() {
    const show = rig(three);
    await show.begin();
    await show.run(1);
    return show;
  }

  it.each(["interrupted", "suspended"] as const)("waits when the context becomes %s on its own", async (taken) => {
    const show = await playing();
    show.context.change(taken);
    await show.run(0.1);
    expect(show.state()).toBe("interrupted");
    const at = show.engine.getSnapshot().positionMs;
    await show.run(30);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "interrupted", positionMs: at });
    expect(show.context.playing()).toEqual([]);

    await show.engine.play();
    await show.run(0.2);
    expect(show.state()).toBe("playing");
    expect(show.context.playing()).toEqual(["welcome"]);
    expect(show.context.sources).toHaveLength(2);
  });

  it("stays interrupted while the call is still going on", async () => {
    const show = await playing();
    show.context.change("interrupted");
    await show.run(0.1);
    show.context.stuck = true;
    await show.engine.play();
    await show.run(1);
    expect(show.state()).toBe("interrupted");
    show.context.change("running");
    await show.run(0.1);
    expect(show.state()).toBe("playing");
  });

  it("stays paused if the call arrives while paused", async () => {
    const show = await playing();
    show.engine.pause();
    await show.run(0.1);
    show.context.change("interrupted");
    await show.run(0.1);
    expect(show.state()).toBe("paused");
    await show.engine.play();
    await show.run(0.1);
    expect(show.state()).toBe("playing");
  });

  it("does not mistake its own pause for a call when play follows at once", async () => {
    const show = await playing();
    show.engine.pause();
    await show.engine.play();
    await show.run(0.2);
    expect(show.state()).toBe("playing");
    expect(show.context.playing()).toEqual(["welcome"]);
  });

  it("can be paused while interrupted", async () => {
    const show = await playing();
    show.context.change("interrupted");
    await show.run(0.1);
    show.engine.pause();
    expect(show.state()).toBe("paused");
  });

  it("stays silent when skipping while interrupted", async () => {
    const show = await playing();
    show.context.change("interrupted");
    await show.run(0.1);
    show.engine.next();
    await show.run(1);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "interrupted", index: 1 });
    expect(show.context.playing()).toEqual([]);
  });

  it("is interrupted if the browser refuses to start the sound", async () => {
    const show = rig(three);
    vi.spyOn(show.context, "resume").mockRejectedValueOnce(new Error("NotAllowedError"));
    await show.engine.play();
    await show.run(0.1);
    expect(show.state()).toBe("interrupted");
    await show.begin();
    expect(show.state()).toBe("playing");
  });
});

describe("EpisodeEngine and the iPhone silent switch", () => {
  it("asks for a playback session, so a silenced phone still plays", async () => {
    const audioSession = { type: "auto" };
    vi.stubGlobal("navigator", { audioSession });
    const show = rig(three);
    expect(audioSession.type).toBe("auto");
    await show.begin();
    expect(audioSession.type).toBe("playback");

    // Recording a note hands the session back; playing again must claim it.
    show.engine.pause();
    audioSession.type = "auto";
    await show.engine.play();
    expect(audioSession.type).toBe("playback");
  });
});

describe("EpisodeEngine loudness", () => {
  it("is read from everything that reaches the speaker", async () => {
    const show = rig(three);
    expect(show.engine.getLevel()).toBe(0);
    await show.begin();
    expect(show.engine.getLevel()).toBeGreaterThan(0);

    const [voice] = show.context.sources;
    const volume = voice!.outputs[0] as FakeGain;
    const meter = volume.outputs[0] as FakeAnalyser;
    expect(meter).toBeInstanceOf(FakeAnalyser);
    expect(meter.outputs).toEqual([show.context.destination]);
  });

  it("is zero when nothing is playing", async () => {
    const show = rig(three);
    await show.begin();
    show.engine.pause();
    expect(show.engine.getLevel()).toBe(0);
  });
});

describe("EpisodeEngine given another episode", () => {
  const tamil = [{ name: "vanakkam" }, { name: "paatti" }, { name: "nandri" }];
  const names = (show: ReturnType<typeof rig>) => show.context.sources.map((source) => source.buffer!.name);

  function withTamil(extra = { language: "ta-IN" } as const) {
    const show = rig(three);
    tamil.forEach((part) => show.server.seconds.set(part.name, 3));
    return { show, other: makeEpisode(tamil, extra) };
  }

  it("stops, and waits at the start of the new one for a tap", async () => {
    const { show, other } = withTamil();
    await show.begin();
    show.engine.jumpTo(1);
    await show.run(0.3);
    show.engine.setEpisode(other);
    await show.run(5);
    expect(show.engine.getSnapshot()).toMatchObject({ state: "idle", index: 0, positionMs: 0 });
    expect(show.engine.getSnapshot().segment?.speakerName).toBe("vanakkam");
    expect(show.context.playing()).toEqual([]);

    await show.begin();
    expect(show.context.playing()).toEqual(["vanakkam"]);
    // The context unlocked by the first tap is kept, and the jingle is not repeated.
    expect(show.createContext).toHaveBeenCalledOnce();
  });

  it("does not repeat the jingle for a change of language", async () => {
    const { show, other } = withTamil();
    await show.begin();
    const notes = show.context.oscillators.length;
    show.engine.setEpisode(other);
    await show.begin();
    expect(show.context.oscillators).toHaveLength(notes);
  });

  it("plays the jingle for a different episode", async () => {
    const show = rig(three);
    await show.begin();
    const notes = show.context.oscillators.length;
    show.engine.setEpisode(makeEpisode(three, { id: "episode-2" }));
    await show.begin();
    expect(show.context.oscillators).toHaveLength(notes * 2);
  });

  it("starts where jumpTo says", async () => {
    const { show, other } = withTamil();
    await show.begin();
    show.engine.setEpisode(other);
    show.engine.jumpTo(2);
    await show.begin();
    expect(show.context.playing()).toEqual(["nandri"]);
  });

  it("never plays a clip of the old one that arrives late", async () => {
    const { show, other } = withTamil();
    const release = show.server.hold(show.episode.segments[0]!.audioUrl!);
    await show.engine.play();
    show.engine.setEpisode(other);
    release();
    await show.run(4);
    expect(names(show)).toEqual([]);
    await show.begin();
    expect(names(show)).toEqual(["vanakkam", "paatti"]);
  });

  it("carries on through a new copy of the same one, using its links", async () => {
    const show = rig(three);
    await show.begin();
    show.engine.setEpisode(makeEpisode(three, {}, 2));
    await show.run(0.2);
    expect(show.state()).toBe("playing");
    expect(show.context.playing()).toEqual(["welcome"]);
    await show.until(() => show.engine.getSnapshot().index === 1);
    expect(show.server.fetch).toHaveBeenLastCalledWith(url("goodbye", 2));
  });

  it("keeps refreshed links when handed the same old copy again", async () => {
    const show = rig(three);
    show.server.expired.add(url("welcome", 1));
    await show.begin();
    show.engine.setEpisode(makeEpisode(three));
    expect(show.engine.getSnapshot().segment?.audioUrl).toBe(url("welcome", 2));
  });

  it("says nothing to subscribers about an identical copy", async () => {
    const show = rig(three);
    const listener = vi.fn();
    show.engine.subscribe(listener);
    show.engine.setEpisode(makeEpisode(three));
    expect(listener).not.toHaveBeenCalled();
  });

  it("plays a part whose audio was made after listening began", async () => {
    const parts = [{ name: "welcome" }, { name: "asha" }, { name: "goodbye", audio: false }];
    const show = rig(parts);
    await show.engine.play();
    await show.run(0.2);
    show.engine.setEpisode(makeEpisode([parts[0]!, parts[1]!, { name: "goodbye" }]));
    await show.until(() => show.state() === "ended");
    expect(names(show)).toContain("goodbye");
  });

  it("plays the next part if its audio arrives after it was lined up as text", async () => {
    const show = rig([{ name: "welcome" }, { name: "asha", audio: false }]);
    await show.begin();
    await show.run(0.5);
    show.engine.setEpisode(makeEpisode([{ name: "welcome" }, { name: "asha" }]));
    await show.until(() => show.state() === "ended");
    expect(names(show)).toContain("asha");
  });

  it("keeps showing the words of a part whose audio arrives while it is on screen", async () => {
    const show = rig([{ name: "note", audio: false }, { name: "goodbye" }]);
    await show.engine.play();
    await show.run(3.5);
    show.engine.setEpisode(makeEpisode([{ name: "note" }, { name: "goodbye" }]));
    expect(show.engine.getSnapshot()).toMatchObject({ index: 0, isTextOnly: true });
  });

  it("does nothing when asked to play an episode with no parts yet", async () => {
    const show = rig([]);
    await show.engine.play();
    expect(show.engine.getSnapshot()).toMatchObject({ state: "idle", segment: null, durationMs: 0 });
  });
});

describe("EpisodeEngine dispose", () => {
  it("silences everything and lets go of the audio context and timer", async () => {
    const show = rig(three);
    await show.begin();
    show.engine.dispose();
    await show.run(1);
    expect(show.context.state).toBe("closed");
    expect(show.context.sources.every((source) => source.cut)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("starts nothing that was still downloading", async () => {
    const show = rig(three);
    const release = show.server.hold(show.episode.segments[0]!.audioUrl!);
    await show.engine.play();
    show.engine.dispose();
    release();
    await show.run(4);
    expect(show.context.sources).toEqual([]);
  });

  it("ignores skips after it, and asks for no new links", async () => {
    const show = rig(three);
    await show.begin();
    show.server.expired.add(url("goodbye", 1));
    const release = show.server.hold(url("goodbye", 1));
    show.engine.jumpTo(1);
    show.engine.dispose();
    release();
    show.engine.next();
    show.engine.previous();
    show.engine.pause();
    await show.run(4);
    expect(show.refresh).not.toHaveBeenCalled();
    expect(show.context.playing()).toEqual([]);
  });

  it("ignores next on the last part afterwards", async () => {
    const show = rig(three);
    await show.begin();
    show.engine.jumpTo(2);
    show.engine.dispose();
    expect(() => show.engine.next()).not.toThrow();
  });

  it("ignores taps that arrive afterwards", async () => {
    const show = rig(three);
    show.engine.dispose();
    await show.engine.play();
    show.engine.next();
    show.engine.setEpisode(makeEpisode(three, { language: "ta-IN" }));
    await show.run(1);
    expect(show.createContext).not.toHaveBeenCalled();
    expect(show.server.fetch).not.toHaveBeenCalled();
  });
});
