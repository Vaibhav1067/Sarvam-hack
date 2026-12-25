// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { createElement, StrictMode, useEffect } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Episode } from "@/lib/contract";
import type { PlayerOptions } from "@/lib/player/types";
import { usePlayer } from "@/lib/player/usePlayer";
import { FakeAudioContext } from "./fakes/audioContext";
import { fakeServer, makeEpisode, url } from "./fakes/show";

const english = [{ name: "welcome" }, { name: "asha" }, { name: "goodbye" }];
const tamil = [{ name: "vanakkam" }, { name: "paatti" }, { name: "nandri" }];

let contexts: FakeAudioContext[] = [];
let server: ReturnType<typeof fakeServer>;
const refresh = vi.fn<PlayerOptions["refresh"]>();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
  contexts = [];
  server = fakeServer();
  [...english, ...tamil].forEach((part) => server.seconds.set(part.name, 3));
  refresh.mockReset().mockImplementation(async () => makeEpisode(english, {}, 2));
  vi.stubGlobal("fetch", server.fetch);
  vi.stubGlobal(
    "AudioContext",
    class extends FakeAudioContext {
      constructor() {
        super();
        contexts.push(this);
      }
    },
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const run = (seconds: number) =>
  act(async () => {
    for (let step = 0; step < Math.round(seconds * 20); step++) {
      contexts.forEach((context) => context.advance(0.05));
      await vi.advanceTimersByTimeAsync(50);
    }
  });

const render = (episode: Episode = makeEpisode(english)) =>
  renderHook((props: { episode: Episode }) => usePlayer({ episode: props.episode, refresh }), {
    initialProps: { episode },
    wrapper: StrictMode,
  });

const heard = () => contexts.flatMap((context) => context.playing());

describe("usePlayer", () => {
  it("is idle and silent until play is called", async () => {
    const hook = render();
    await run(1);
    expect(hook.result.current).toMatchObject({ state: "idle", index: 0, positionMs: 0, isTextOnly: false });
    expect(hook.result.current.segment?.speakerName).toBe("welcome");
    expect(hook.result.current.durationMs).toBeGreaterThan(0);
    expect(hook.result.current.getLevel()).toBe(0);
    expect(contexts).toEqual([]);
    expect(server.fetch).not.toHaveBeenCalled();
  });

  it("plays from a tap and follows the show", async () => {
    const hook = render();
    await act(() => hook.result.current.play());
    await run(3.5);
    expect(hook.result.current.state).toBe("playing");
    expect(heard()).toEqual(["welcome"]);
    expect(hook.result.current.positionMs).toBeGreaterThan(0);
    expect(hook.result.current.getLevel()).toBeGreaterThan(0);

    await act(async () => hook.result.current.next());
    await run(0.2);
    expect(hook.result.current).toMatchObject({ index: 1 });
    await act(async () => hook.result.current.previous());
    await run(0.2);
    expect(hook.result.current.index).toBe(0);
    await act(async () => hook.result.current.jumpTo(2));
    await act(async () => hook.result.current.pause());
    expect(hook.result.current).toMatchObject({ index: 2, state: "paused" });
    expect(contexts).toHaveLength(1);
  });

  it("keeps the same functions from one render to the next", async () => {
    const hook = render();
    const before = hook.result.current;
    await act(() => hook.result.current.play());
    await run(1);
    for (const name of ["getLevel", "play", "pause", "next", "previous", "jumpTo"] as const) {
      expect(hook.result.current[name]).toBe(before[name]);
    }
  });

  it("stops and returns to the start when the language changes", async () => {
    const hook = render();
    await act(() => hook.result.current.play());
    await run(3.5);
    hook.rerender({ episode: makeEpisode(tamil, { language: "ta-IN" }) });
    await run(1);
    expect(hook.result.current).toMatchObject({ state: "idle", index: 0, positionMs: 0 });
    expect(hook.result.current.segment?.speakerName).toBe("vanakkam");
    expect(heard()).toEqual([]);
  });

  it("lets an effect choose where the new language starts", async () => {
    const hook = renderHook(
      ({ episode }: { episode: Episode }) => {
        const player = usePlayer({ episode, refresh });
        const { jumpTo } = player;
        useEffect(() => {
          if (episode.language === "ta-IN") jumpTo(2);
        }, [episode, jumpTo]);
        return player;
      },
      { initialProps: { episode: makeEpisode(english) }, wrapper: StrictMode },
    );
    hook.rerender({ episode: makeEpisode(tamil, { language: "ta-IN" }) });
    expect(hook.result.current).toMatchObject({ state: "idle", index: 2 });
    expect(hook.result.current.segment?.speakerName).toBe("nandri");
  });

  it("does not loop when handed a new copy of the episode on every render", async () => {
    let renders = 0;
    const hook = renderHook(() => {
      renders += 1;
      return usePlayer({ episode: makeEpisode(english), refresh });
    });
    await act(() => hook.result.current.play());
    await run(1);
    expect(renders).toBeLessThan(20);
  });

  it("uses the refresh function from the latest render", async () => {
    server.expired.add(url("welcome", 1));
    const stale = vi.fn<PlayerOptions["refresh"]>();
    const hook = renderHook(({ fetchAgain }) => usePlayer({ episode: makeEpisode(english), refresh: fetchAgain }), {
      initialProps: { fetchAgain: stale },
    });
    hook.rerender({ fetchAgain: refresh });
    await act(() => hook.result.current.play());
    await run(3.5);
    expect(stale).not.toHaveBeenCalled();
    expect(refresh).toHaveBeenCalledOnce();
    expect(heard()).toEqual(["welcome"]);
  });

  it("cleans up when the screen is left, and stays silent", async () => {
    const hook = render();
    await act(() => hook.result.current.play());
    await run(3.5);
    const { play } = hook.result.current;
    hook.unmount();
    expect(contexts[0]!.state).toBe("closed");
    expect(vi.getTimerCount()).toBe(0);
    await play();
    await run(1);
    expect(contexts).toHaveLength(1);
    expect(heard()).toEqual([]);
  });

  it("renders on the server as an idle player", () => {
    function Screen() {
      const player = usePlayer({ episode: makeEpisode(english), refresh });
      return createElement("p", null, `${player.state} ${player.segment?.speakerName}`);
    }
    expect(renderToString(createElement(Screen))).toBe("<p>idle welcome</p>");
    expect(contexts).toEqual([]);
  });
});
