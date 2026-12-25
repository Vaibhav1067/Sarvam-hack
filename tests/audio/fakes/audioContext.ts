/**
 * A pretend Web Audio context whose clock only moves when a test says so, and which
 * remembers what was scheduled. Decoded "audio" is just a name and a length.
 */

type Automation = ["set" | "linear" | "exponential", number, number];

export class FakeParam {
  events: Automation[] = [];
  constructor(public value: number) {}
  setValueAtTime(value: number, time: number) {
    this.events.push(["set", value, time]);
    return this;
  }
  linearRampToValueAtTime(value: number, time: number) {
    this.events.push(["linear", value, time]);
    return this;
  }
  exponentialRampToValueAtTime(value: number, time: number) {
    if (value <= 0) throw new RangeError("exponential ramps cannot reach zero");
    this.events.push(["exponential", value, time]);
    return this;
  }
}

export class FakeNode {
  outputs: (FakeNode | FakeParam)[] = [];
  connect<T extends FakeNode | FakeParam>(target: T): T {
    this.outputs.push(target);
    return target;
  }
  disconnect() {
    this.outputs = [];
  }
}

export class FakeGain extends FakeNode {
  gain = new FakeParam(1);
}

export class FakeOscillator extends FakeNode {
  type = "sine";
  frequency = new FakeParam(440);
  startedAt: number | null = null;
  stoppedAt: number | null = null;
  start(when = 0) {
    this.startedAt = when;
  }
  stop(when = 0) {
    this.stoppedAt = when;
  }
}

export type FakeBuffer = { name: string; duration: number };

export class FakeSource extends FakeNode {
  buffer: FakeBuffer | null = null;
  onended: (() => void) | null = null;
  startedAt = 0;
  offset = 0;
  length = 0;
  cut = false;
  finished = false;
  start(when = 0, offset = 0, duration?: number) {
    this.startedAt = when;
    this.offset = offset;
    this.length = duration ?? this.buffer!.duration - offset;
  }
  stop() {
    this.cut = true;
  }
  get endsAt() {
    return this.startedAt + this.length;
  }
}

export class FakeAnalyser extends FakeNode {
  fftSize = 32;
  constructor(private context: FakeAudioContext) {
    super();
  }
  getByteTimeDomainData(target: Uint8Array) {
    target.forEach((_, i) => (target[i] = i % 2 ? 256 - this.context.loudness : this.context.loudness));
  }
}

export class FakeAudioContext {
  currentTime = 0;
  state: "suspended" | "running" | "interrupted" | "closed" = "suspended";
  onstatechange: (() => void) | null = null;
  destination = new FakeNode();
  sources: FakeSource[] = [];
  oscillators: FakeOscillator[] = [];
  gains: FakeGain[] = [];
  loudness = 180;
  /** Set to make resume() leave the context as it is, as during a phone call. */
  stuck = false;

  createGain() {
    const node = new FakeGain();
    this.gains.push(node);
    return node;
  }
  createOscillator() {
    const node = new FakeOscillator();
    this.oscillators.push(node);
    return node;
  }
  createBufferSource() {
    const node = new FakeSource();
    this.sources.push(node);
    return node;
  }
  createAnalyser() {
    return new FakeAnalyser(this);
  }
  decodeAudioData(data: ArrayBuffer): Promise<FakeBuffer> {
    const [name = "", seconds = ""] = new TextDecoder().decode(data).split("|");
    if (!(Number(seconds) > 0)) return Promise.reject(new Error("EncodingError"));
    return Promise.resolve({ name, duration: Number(seconds) });
  }
  resume() {
    // Like an iPhone during a call, a stuck context leaves the promise unanswered.
    if (this.stuck) return new Promise<void>(() => {});
    this.change("running");
    return Promise.resolve();
  }
  suspend() {
    this.change("suspended");
    return Promise.resolve();
  }
  close() {
    this.change("closed");
    return Promise.resolve();
  }
  /** Also used by tests to play the part of the system, such as a phone call. */
  change(state: FakeAudioContext["state"]) {
    if (state === this.state) return;
    this.state = state;
    queueMicrotask(() => this.onstatechange?.());
  }
  /** Moves the audio clock, which only runs while the context does. */
  advance(seconds: number) {
    if (this.state !== "running") return;
    this.currentTime = Math.round((this.currentTime + seconds) * 1000) / 1000;
    for (const source of this.sources) {
      if (!source.finished && !source.cut && source.endsAt <= this.currentTime) {
        source.finished = true;
        source.onended?.();
      }
    }
  }
  /** Names of the clips that can be heard at this moment. */
  playing(): string[] {
    if (this.state !== "running") return [];
    return this.sources
      .filter((source) => !source.cut && source.startedAt <= this.currentTime && this.currentTime < source.endsAt)
      .map((source) => source.buffer!.name);
  }
}

export const asAudioContext = (fake: FakeAudioContext) => fake as unknown as AudioContext;
