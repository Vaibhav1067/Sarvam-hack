// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_NOTE_MS } from "@/lib/contract";
import { useRecorder } from "@/lib/recorder/useRecorder";
import { domError, fakeClock, installMicrophone, mic, FakeMicContext } from "./fakes/microphone";

let made: string[] = [];
let revoked: string[] = [];

beforeEach(() => {
  fakeClock();
  installMicrophone();
  made = [];
  revoked = [];
  URL.createObjectURL = () => {
    made.push(`blob:${made.length + 1}`);
    return made.at(-1)!;
  };
  URL.revokeObjectURL = (url: string) => void revoked.push(url);
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const render = () => renderHook(() => useRecorder(), { wrapper: StrictMode });
type Hook = ReturnType<typeof render>;

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const start = (hook: Hook) => act(() => hook.result.current.start());
async function recordFor(hook: Hook, ms: number) {
  await start(hook);
  await wait(ms);
  await act(async () => hook.result.current.stop());
}

describe("useRecorder", () => {
  it("starts idle, silent and without touching the microphone", () => {
    const { result } = render();
    expect(result.current).toMatchObject({
      state: "idle",
      error: null,
      elapsedMs: 0,
      remainingMs: MAX_NOTE_MS,
      recording: null,
    });
    expect(result.current.getLevel()).toBe(0);
    expect(mic.getUserMedia).not.toHaveBeenCalled();
  });

  it("records, counts the time and offers the result for review", async () => {
    const hook = render();
    await start(hook);
    expect(hook.result.current.state).toBe("recording");
    await wait(3_000);
    expect(hook.result.current.elapsedMs).toBe(3_000);
    expect(hook.result.current.remainingMs).toBe(MAX_NOTE_MS - 3_000);
    FakeMicContext.loudness = 180;
    expect(hook.result.current.getLevel()).toBeGreaterThan(0);

    await act(async () => hook.result.current.stop());
    expect(hook.result.current.state).toBe("review");
    expect(hook.result.current.recording).toMatchObject({ durationMs: 3_000, url: "blob:1", mimeType: "audio/mp4;codecs=mp4a.40.2" });
    expect(mic.released()).toBe(true);
  });

  it("shows asking while the browser waits for permission", async () => {
    mic.getUserMedia.mockReturnValue(new Promise(() => {}));
    const hook = render();
    await act(async () => void hook.result.current.start());
    expect(hook.result.current.state).toBe("asking");
    await act(async () => hook.result.current.stop());
    expect(hook.result.current.state).toBe("idle");
    expect(mic.released()).toBe(true);
  });

  it("opens only one stream for a double tap", async () => {
    const hook = render();
    await act(async () => {
      const first = hook.result.current.start();
      const second = hook.result.current.start();
      await Promise.all([first, second]);
    });
    await start(hook);
    expect(mic.getUserMedia).toHaveBeenCalledOnce();
    expect(mic.recorders).toHaveLength(1);
    expect(hook.result.current.state).toBe("recording");
  });

  it("stops by itself at the limit", async () => {
    const hook = render();
    await start(hook);
    await wait(MAX_NOTE_MS);
    expect(hook.result.current.state).toBe("review");
    expect(hook.result.current.remainingMs).toBe(0);
  });

  it("says too short for a quick tap and makes no URL for it", async () => {
    const hook = render();
    await recordFor(hook, 500);
    expect(hook.result.current).toMatchObject({ state: "error", error: "too_short", recording: null });
    expect(made).toEqual([]);
    expect(mic.released()).toBe(true);
  });

  it("shows why it could not start, and lets the person try again", async () => {
    mic.getUserMedia.mockRejectedValueOnce(domError("NotAllowedError"));
    const hook = render();
    await start(hook);
    expect(hook.result.current).toMatchObject({ state: "error", error: "denied" });
    await start(hook);
    expect(hook.result.current).toMatchObject({ state: "recording", error: null });
  });

  it("releases the microphone when the screen is left mid recording", async () => {
    const hook = render();
    await start(hook);
    hook.unmount();
    expect(mic.released()).toBe(true);
    expect(mic.recorders[0]!.state).toBe("inactive");
    expect(made).toEqual([]);
  });

  it("releases a microphone allowed after the screen was left", async () => {
    let allow = () => {};
    mic.getUserMedia.mockImplementation(async () => {
      await new Promise<void>((resolve) => (allow = resolve));
      const { FakeStream } = await import("./fakes/microphone");
      const stream = new FakeStream();
      mic.streams.push(stream);
      return stream;
    });
    const hook = render();
    await act(async () => void hook.result.current.start());
    hook.unmount();
    await act(async () => allow());
    await wait(0);
    expect(mic.streams).toHaveLength(1);
    expect(mic.released()).toBe(true);
    expect(mic.recorders).toHaveLength(0);
  });

  it("does not open the microphone from a call made after the screen was left", async () => {
    const hook = render();
    const { start: staleStart } = hook.result.current;
    hook.unmount();
    await act(() => staleStart());
    expect(mic.getUserMedia).not.toHaveBeenCalled();
  });
});

describe("useRecorder with a finished recording", () => {
  it("throws it away and frees its URL", async () => {
    const hook = render();
    await recordFor(hook, 3_000);
    await act(async () => hook.result.current.discard());
    expect(hook.result.current).toMatchObject({ state: "idle", recording: null, elapsedMs: 0 });
    expect(revoked).toEqual(["blob:1"]);
  });

  it("can be discarded while still recording", async () => {
    const hook = render();
    await start(hook);
    await act(async () => hook.result.current.discard());
    expect(hook.result.current).toMatchObject({ state: "idle", recording: null });
    expect(mic.released()).toBe(true);
    expect(made).toEqual([]);
  });

  it("frees the old URL when recording again and when the screen is left", async () => {
    const hook = render();
    await recordFor(hook, 3_000);
    await start(hook);
    expect(revoked).toEqual(["blob:1"]);
    await wait(3_000);
    await act(async () => hook.result.current.stop());
    hook.unmount();
    expect(revoked).toEqual(["blob:1", "blob:2"]);
  });

  it("puts back a recording kept after a failed upload", async () => {
    const hook = render();
    const kept = { blob: new Blob(["voice"]), mimeType: "audio/mp4", durationMs: 9_000 };
    await act(async () => hook.result.current.restore(kept));
    expect(hook.result.current).toMatchObject({ state: "review", elapsedMs: 9_000, recording: { ...kept, url: "blob:1" } });
    await act(async () => hook.result.current.restore({ ...kept, durationMs: 4_000 }));
    expect(revoked).toEqual(["blob:1"]);
    expect(mic.getUserMedia).not.toHaveBeenCalled();
  });
});
