/** A pretend microphone, MediaRecorder and AudioContext, enough to drive the recorder. */
import { vi } from "vitest";

export class FakeTrack extends EventTarget {
  readyState: "live" | "ended" = "live";
  /** Like the real thing, stopping a track yourself does not fire "ended". */
  stop() {
    this.readyState = "ended";
  }
  /** The system takes the microphone away, such as for an incoming call. */
  endByItself() {
    this.readyState = "ended";
    this.dispatchEvent(new Event("ended"));
  }
}

export class FakeStream {
  readonly tracks = [new FakeTrack()];
  getTracks() {
    return this.tracks;
  }
  getAudioTracks() {
    return this.tracks;
  }
}

export class FakeMicContext {
  state = "suspended";
  /** Byte time-domain value the analyser reports. 128 is silence. */
  static loudness = 128;
  constructor() {
    mic.contexts.push(this);
  }
  resume() {
    this.state = "running";
    return Promise.resolve();
  }
  close() {
    this.state = "closed";
    return Promise.resolve();
  }
  createMediaStreamSource() {
    return { connect: () => {}, disconnect: () => {} };
  }
  createAnalyser() {
    return {
      fftSize: 32,
      getByteTimeDomainData: (target: Uint8Array) => {
        target.forEach((_, i) => (target[i] = i % 2 ? 256 - FakeMicContext.loudness : FakeMicContext.loudness));
      },
    };
  }
}

export class FakeMediaRecorder {
  static isTypeSupported(type: string) {
    return mic.supportedTypes.includes(type);
  }
  state: "inactive" | "recording" = "inactive";
  readonly mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(
    readonly stream: FakeStream,
    readonly options?: { mimeType?: string },
  ) {
    if (mic.recorderError) throw mic.recorderError;
    this.mimeType = options?.mimeType ?? "audio/webm";
    mic.recorders.push(this);
  }
  start() {
    this.state = "recording";
  }
  stop() {
    if (this.state === "inactive") throw new Error("InvalidStateError");
    this.state = "inactive";
    queueMicrotask(() => this.flush());
  }
  /** The browser stops the recorder on its own. */
  stopByItself() {
    this.state = "inactive";
    this.flush();
  }
  private flush() {
    this.ondataavailable?.({ data: new Blob([mic.chunk], { type: this.mimeType }) });
    this.onstop?.();
  }
}

export const mic = {
  supportedTypes: [] as string[],
  streams: [] as FakeStream[],
  recorders: [] as FakeMediaRecorder[],
  contexts: [] as FakeMicContext[],
  constraints: [] as unknown[],
  chunk: "voice",
  recorderError: null as Error | null,
  getUserMedia: vi.fn<(constraints: unknown) => Promise<FakeStream>>(),
  /** True when every microphone track is stopped and every AudioContext is closed. */
  released() {
    return (
      mic.streams.every((stream) => stream.tracks.every((track) => track.readyState === "ended")) &&
      mic.contexts.every((context) => context.state === "closed")
    );
  },
};

export const domError = (name: string) => Object.assign(new Error(name), { name });

/** Puts the fakes where the browser's own objects would be. Undone by unstubGlobals. */
export function installMicrophone(navigatorExtras: Record<string, unknown> = {}) {
  mic.supportedTypes = ["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus"];
  mic.streams = [];
  mic.recorders = [];
  mic.contexts = [];
  mic.constraints = [];
  mic.chunk = "voice";
  mic.recorderError = null;
  FakeMicContext.loudness = 128;
  mic.getUserMedia.mockReset().mockImplementation(async (constraints) => {
    mic.constraints.push(constraints);
    const stream = new FakeStream();
    mic.streams.push(stream);
    return stream;
  });
  vi.stubGlobal("navigator", { mediaDevices: { getUserMedia: mic.getUserMedia }, ...navigatorExtras });
  vi.stubGlobal("MediaRecorder", FakeMediaRecorder);
  vi.stubGlobal("AudioContext", FakeMicContext);
}

/** Lets promises and queued microtasks finish while timers are faked. */
export const settle = () => vi.advanceTimersByTimeAsync(0);

export const fakeClock = () =>
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "performance"] });
