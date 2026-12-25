import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { startCapture, type CaptureEvents } from "@/lib/recorder/capture";
import { domError, fakeClock, installMicrophone, mic, FakeMicContext, FakeStream, settle } from "./fakes/microphone";

function listen() {
  return {
    onStarted: vi.fn<CaptureEvents["onStarted"]>(),
    onTick: vi.fn<CaptureEvents["onTick"]>(),
    onFinished: vi.fn<CaptureEvents["onFinished"]>(),
    onError: vi.fn<CaptureEvents["onError"]>(),
  };
}

beforeEach(() => {
  fakeClock();
  installMicrophone();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("startCapture", () => {
  it("opens one cleaned-up microphone and records in the best supported type", async () => {
    const events = listen();
    await startCapture(events).ready;
    expect(mic.constraints).toEqual([
      { audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } },
    ]);
    expect(mic.recorders).toHaveLength(1);
    expect(mic.recorders[0]!.options).toEqual({ mimeType: "audio/mp4;codecs=mp4a.40.2" });
    expect(mic.recorders[0]!.state).toBe("recording");
    expect(events.onStarted).toHaveBeenCalledOnce();
  });

  it("lets the browser choose when no listed type is supported", async () => {
    mic.supportedTypes = [];
    await startCapture(listen()).ready;
    expect(mic.recorders[0]!.options).toBeUndefined();
  });

  it("hands over the recording with a length it measured itself", async () => {
    const events = listen();
    const capture = startCapture(events);
    await capture.ready;
    await vi.advanceTimersByTimeAsync(4_200);
    capture.stop();
    await settle();
    expect(events.onFinished).toHaveBeenCalledOnce();
    const [result] = events.onFinished.mock.calls[0]!;
    expect(result.durationMs).toBe(4_200);
    expect(result.mimeType).toBe("audio/mp4;codecs=mp4a.40.2");
    expect(result.blob.type).toBe("audio/mp4;codecs=mp4a.40.2");
    expect(await result.blob.text()).toBe("voice");
  });

  it("reports the time while recording", async () => {
    const events = listen();
    await startCapture(events).ready;
    await vi.advanceTimersByTimeAsync(1_000);
    expect(events.onTick).toHaveBeenLastCalledWith(1_000);
  });

  it("reads the loudness while recording and zero afterwards", async () => {
    const capture = startCapture(listen());
    await capture.ready;
    expect(capture.getLevel()).toBe(0);
    FakeMicContext.loudness = 180;
    expect(capture.getLevel()).toBeGreaterThan(0.5);
    capture.stop();
    expect(capture.getLevel()).toBe(0);
  });

  it("stops by itself at 28 seconds", async () => {
    const events = listen();
    await startCapture(events).ready;
    await vi.advanceTimersByTimeAsync(27_999);
    expect(events.onFinished).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(mic.recorders[0]!.state).toBe("inactive");
    expect(events.onFinished.mock.calls[0]![0].durationMs).toBe(28_000);
    expect(mic.released()).toBe(true);
  });

  it("releases the microphone as soon as it is stopped", async () => {
    const capture = startCapture(listen());
    await capture.ready;
    expect(mic.released()).toBe(false);
    capture.stop();
    expect(mic.released()).toBe(true);
  });

  it("throws the recording away and releases the microphone when cancelled", async () => {
    const events = listen();
    const capture = startCapture(events);
    await capture.ready;
    await vi.advanceTimersByTimeAsync(3_000);
    capture.cancel();
    await settle();
    expect(events.onFinished).not.toHaveBeenCalled();
    expect(events.onError).not.toHaveBeenCalled();
    expect(mic.released()).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("releases a microphone that is allowed only after being cancelled", async () => {
    const events = listen();
    const capture = startCapture(events);
    capture.cancel();
    await capture.ready;
    expect(mic.recorders).toHaveLength(0);
    expect(events.onStarted).not.toHaveBeenCalled();
    expect(mic.released()).toBe(true);
  });

  it("treats a stop before permission as a cancel", async () => {
    const events = listen();
    const capture = startCapture(events);
    capture.stop();
    await capture.ready;
    expect(mic.recorders).toHaveLength(0);
    expect(events.onStarted).not.toHaveBeenCalled();
    expect(mic.released()).toBe(true);
  });
});

describe("startCapture when something goes wrong", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["NotFoundError", "no_microphone"],
    ["NotReadableError", "failed"],
  ])("reports %s from the microphone as %s", async (name, expected) => {
    mic.getUserMedia.mockRejectedValue(domError(name));
    const events = listen();
    await startCapture(events).ready;
    expect(events.onError).toHaveBeenCalledExactlyOnceWith(expected);
    expect(mic.released()).toBe(true);
  });

  it("says unsupported without MediaRecorder, and does not ask for the microphone", async () => {
    vi.stubGlobal("MediaRecorder", undefined);
    const events = listen();
    await startCapture(events).ready;
    expect(events.onError).toHaveBeenCalledExactlyOnceWith("unsupported");
    expect(mic.getUserMedia).not.toHaveBeenCalled();
  });

  it("says unsupported where there is no microphone access, such as plain http", async () => {
    vi.stubGlobal("navigator", {});
    const events = listen();
    await startCapture(events).ready;
    expect(events.onError).toHaveBeenCalledExactlyOnceWith("unsupported");
  });

  it("releases the microphone when the recorder cannot be made", async () => {
    mic.recorderError = domError("NotSupportedError");
    const events = listen();
    await startCapture(events).ready;
    expect(events.onError).toHaveBeenCalledExactlyOnceWith("unsupported");
    expect(mic.released()).toBe(true);
  });

  it("still records when there is no AudioContext for the level meter", async () => {
    vi.stubGlobal("AudioContext", undefined);
    const events = listen();
    const capture = startCapture(events);
    await capture.ready;
    expect(events.onStarted).toHaveBeenCalledOnce();
    expect(capture.getLevel()).toBe(0);
  });

  it("keeps what was recorded when a phone call takes the microphone", async () => {
    const events = listen();
    await startCapture(events).ready;
    await vi.advanceTimersByTimeAsync(5_000);
    mic.streams[0]!.tracks[0]!.endByItself();
    await settle();
    expect(events.onFinished.mock.calls[0]![0].durationMs).toBe(5_000);
    expect(mic.released()).toBe(true);
  });

  it("keeps what was recorded when the browser stops the recorder itself", async () => {
    const events = listen();
    await startCapture(events).ready;
    await vi.advanceTimersByTimeAsync(5_000);
    mic.recorders[0]!.stopByItself();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(events.onFinished).toHaveBeenCalledOnce();
    expect(events.onFinished.mock.calls[0]![0].durationMs).toBe(5_000);
    expect(mic.released()).toBe(true);
  });

  it("fails when a long recording comes out empty", async () => {
    mic.chunk = "";
    const events = listen();
    const capture = startCapture(events);
    await capture.ready;
    await vi.advanceTimersByTimeAsync(5_000);
    capture.stop();
    await settle();
    expect(events.onError).toHaveBeenCalledExactlyOnceWith("failed");
    expect(events.onFinished).not.toHaveBeenCalled();
  });

  it("passes on an empty quick tap, so it can be called too short", async () => {
    mic.chunk = "";
    const events = listen();
    const capture = startCapture(events);
    await capture.ready;
    await vi.advanceTimersByTimeAsync(200);
    capture.stop();
    await settle();
    expect(events.onFinished.mock.calls[0]![0].durationMs).toBe(200);
    expect(events.onError).not.toHaveBeenCalled();
  });

  it("keeps a long recording that ended in a recorder error", async () => {
    const events = listen();
    await startCapture(events).ready;
    await vi.advanceTimersByTimeAsync(5_000);
    mic.recorders[0]!.onerror!();
    mic.recorders[0]!.stopByItself();
    expect(events.onFinished).toHaveBeenCalledOnce();
  });

  it("fails when a recorder error cuts it off straight away", async () => {
    const events = listen();
    await startCapture(events).ready;
    mic.recorders[0]!.onerror!();
    mic.recorders[0]!.stopByItself();
    expect(events.onError).toHaveBeenCalledExactlyOnceWith("failed");
    expect(events.onFinished).not.toHaveBeenCalled();
  });
});

describe("startCapture on an iPhone", () => {
  it("leaves the playback audio session, which would block the microphone", async () => {
    const audioSession = { type: "playback" };
    installMicrophone({ audioSession });
    let typeWhenAsked = "";
    mic.getUserMedia.mockImplementation(async () => {
      typeWhenAsked = audioSession.type;
      return new FakeStream();
    });
    await startCapture(listen()).ready;
    expect(typeWhenAsked).toBe("auto");
  });
});
