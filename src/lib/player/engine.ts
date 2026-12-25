/**
 * Plays an episode part by part through Web Audio. Every clip is decoded and scheduled on
 * the audio clock, because iPhones ignore volume changes on audio elements and fades need
 * gain nodes. Framework free; usePlayer connects it to React.
 */
import type { Episode, Segment } from "../contract";
import { readLevel } from "../recorder/level";
import { JINGLE_SECONDS, playJingle } from "./jingle";
import { buildTimeline, clipWindow, gapSeconds, readingSeconds, type TimedPart } from "./timeline";
import type { Player, PlayerState } from "./types";

export type EngineOptions = {
  episode: Episode;
  /** Fetches the episode again when an audio link has expired. */
  refresh: () => Promise<Episode>;
  createContext: () => AudioContext;
  fetch: (url: string) => Promise<Pick<Response, "ok" | "arrayBuffer">>;
};

export type PlayerSnapshot = Pick<
  Player,
  "state" | "index" | "segment" | "isTextOnly" | "positionMs" | "durationMs"
>;

/** A decoded clip, or null for a part that is shown as text. */
type Clip = AudioBuffer | null;

/** A part with its place on the audio clock. */
type Scheduled = TimedPart & { index: number; startAt: number };

const TICK_MS = 100;
/** A moment for the audio clock to start before the first sound is due. */
const LEAD_S = 0.05;
/** The position is reported in steps of at least this, so screens redraw gently. */
const POSITION_STEP_MS = 200;
/** "Previous" restarts the part when this far into it, and otherwise goes back one. */
const RESTART_AFTER_S = 2;
/** How fast a translation comes in over the voice it follows. */
const FADE_IN_S = 0.25;

export class EpisodeEngine {
  private readonly options: EngineOptions;
  private episode: Episode;
  /** The last copy handed in from outside. A refresh may have given us newer links since. */
  private given: Episode;
  private context: AudioContext | null = null;
  /** Everything audible passes through here on its way to the speaker. */
  private output: AnalyserNode | null = null;
  private readonly listeners = new Set<() => void>();

  /** Both are replaced, not cleared, so late work for an old episode writes nowhere. */
  private clips = new Map<number, Promise<Clip>>();
  private measured = new Map<number, Omit<TimedPart, "segment">>();
  /** Parts whose download failed. They are tried again after the next skip or replay. */
  private readonly failed = new Set<number>();
  /** The refresh in progress, shared by every download that fails while it runs. */
  private refreshing: Promise<boolean> | null = null;

  private index = 0;
  private current: Scheduled | null = null;
  private queued: Scheduled | null = null;
  /** Everything scheduled or sounding, so that a skip can silence all of it. */
  private readonly sources = new Set<AudioBufferSourceNode>();
  private intro: { stop: () => void } | null = null;
  /**
   * Raised by every skip. Work started under an older number is out of date, so a slow
   * download can never begin playing a part the listener has left.
   */
  private generation = 0;
  private started = false;
  private ended = false;
  private paused = false;
  private interrupted = false;
  /** Calls to resume() still unanswered. A "suspended" state is expected until then. */
  private resuming = 0;
  private introPlayed = false;
  private ticker: ReturnType<typeof setInterval> | undefined;
  private disposed = false;
  private snapshot: PlayerSnapshot;

  constructor(options: EngineOptions) {
    this.options = options;
    this.episode = options.episode;
    this.given = options.episode;
    this.snapshot = this.read();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  getSnapshot = (): PlayerSnapshot => this.snapshot;

  getLevel = (): number => (this.output && this.state() === "playing" ? readLevel(this.output) : 0);

  /** Call from a tap: the first one creates the audio context, which browsers require. */
  play = async (): Promise<void> => {
    if (this.disposed || this.episode.segments.length === 0) return;
    const context = this.open();
    this.paused = false;
    this.resume(context);
    if (!this.started) {
      this.started = true;
      void this.startFrom(this.index, this.playIntro(context));
    } else if (this.ended) {
      this.ended = false;
      void this.startFrom(0, context.currentTime);
    }
    this.emit();
  };

  /** Suspending the context stops the audio clock, so everything holds its place. */
  pause = (): void => {
    if (this.disposed || !this.started || this.ended || this.paused) return;
    this.paused = true;
    this.interrupted = false;
    this.context!.suspend().catch(() => {});
    this.emit();
  };

  /** Plays the jingle if it is due, and returns when the first part may begin. */
  private playIntro(context: AudioContext): number {
    if (this.introPlayed || this.index !== 0) return context.currentTime;
    this.introPlayed = true;
    const at = context.currentTime + LEAD_S;
    this.intro = playJingle(context, this.output!, at);
    return at + JINGLE_SECONDS;
  }

  /** For good: a late download or a stray tap makes no sound after this. */
  dispose = (): void => {
    this.disposed = true;
    this.silence();
    clearInterval(this.ticker);
    this.listeners.clear();
    if (this.context) {
      this.context.onstatechange = null;
      this.context.close().catch(() => {});
      this.context = null;
    }
  };

  // -------------------------------------------------------------------------
  // The episode
  // -------------------------------------------------------------------------

  /**
   * A new copy of the same episode only brings new links. Another episode, or another
   * language, stops the sound and waits at its first part for a tap.
   */
  setEpisode = (episode: Episode): void => {
    const news = !sameParts(episode, this.given);
    this.given = episode;
    if (this.isLoaded(episode)) {
      if (news) this.adopt(episode);
      return;
    }
    if (episode.id !== this.episode.id) this.introPlayed = false;
    this.silence();
    this.clips = new Map();
    this.measured = new Map();
    this.refreshing = null;
    this.episode = episode;
    this.index = 0;
    this.started = false;
    this.ended = false;
    this.paused = false;
    this.interrupted = false;
    // The context stays: it was unlocked by a tap, which a new one would need again.
    this.context?.suspend().catch(() => {});
    this.emit();
  };

  // -------------------------------------------------------------------------
  // The audio context
  // -------------------------------------------------------------------------

  private open(): AudioContext {
    if (!this.context) {
      this.context = this.options.createContext();
      this.context.onstatechange = () => this.contextChanged();
      this.output = this.context.createAnalyser();
      this.output.fftSize = 256;
      this.output.connect(this.context.destination);
    }
    return this.context;
  }

  /** Not awaited by callers: during a phone call iPhones may not answer for minutes. */
  private resume(context: AudioContext): void {
    claimSpeaker();
    if (context.state === "running") this.interrupted = false;
    this.resuming++;
    context
      .resume()
      .catch(() => {})
      .finally(() => {
        this.resuming--;
        this.contextChanged();
      });
  }

  /** Notices when a phone call or another app takes the speaker. */
  private contextChanged(): void {
    const context = this.context;
    if (!context || !this.started || this.ended || this.paused) return;
    if (context.state === "running") {
      this.interrupted = false;
    } else if (context.state === "interrupted" || this.resuming === 0) {
      this.interrupted = true;
      // Stops the system restarting the show by itself. The listener taps play.
      context.suspend().catch(() => {});
    }
    this.emit();
  }

  // -------------------------------------------------------------------------
  // Skipping
  // -------------------------------------------------------------------------

  jumpTo = (target: number): void => {
    const last = this.episode.segments.length - 1;
    if (this.disposed || last < 0) return;
    this.silence();
    this.index = Math.min(last, Math.max(0, Math.trunc(target)));
    if (this.ended) {
      // A tap on a part after the show is over asks to hear it.
      this.ended = false;
      this.resume(this.context!);
    }
    if (this.started) void this.startFrom(this.index, this.context!.currentTime);
    else this.emit();
  };

  next = (): void => {
    if (this.disposed || this.ended) return;
    if (this.index < this.episode.segments.length - 1) this.jumpTo(this.index + 1);
    else if (this.started) this.finish();
  };

  previous = (): void => {
    const restart = this.ended || this.elapsed() > RESTART_AFTER_S;
    this.jumpTo(restart ? this.index : this.index - 1);
  };

  private silence(): void {
    this.generation++;
    for (const source of this.sources) {
      source.stop();
      source.disconnect();
    }
    this.sources.clear();
    this.intro?.stop();
    this.intro = null;
    this.current = null;
    this.queued = null;
    for (const index of this.failed) this.clips.delete(index);
    this.failed.clear();
  }

  private finish(): void {
    this.silence();
    this.ended = true;
    this.context!.suspend().catch(() => {});
    this.emit();
  }

  // -------------------------------------------------------------------------
  // Loading
  // -------------------------------------------------------------------------

  private load(index: number): Promise<Clip> {
    const { clips, measured } = this;
    let clip = clips.get(index);
    if (!clip) {
      const segment = this.episode.segments[index]!;
      const failed = () => void (clips === this.clips && this.failed.add(index));
      clip = this.fetchClip(segment, failed).then((buffer) => {
        measured.set(index, measure(segment, buffer));
        return buffer;
      });
      clips.set(index, clip);
    }
    return clip;
  }

  private async fetchClip(segment: Segment, failed: () => void): Promise<Clip> {
    if (segment.audioUrl === null) return null;
    let bytes = await this.download(segment.audioUrl);
    if (!bytes) {
      const link = await this.freshLink(segment.id, segment.audioUrl);
      if (link) bytes = await this.download(link);
    }
    if (!bytes) {
      failed(); // The network may be back by the next visit.
      return null;
    }
    try {
      return await this.context!.decodeAudioData(bytes);
    } catch {
      return null; // A format this phone cannot read. The words are still on screen.
    }
  }

  private async download(url: string): Promise<ArrayBuffer | null> {
    try {
      const response = await this.options.fetch(url);
      return response.ok ? await response.arrayBuffer() : null;
    } catch {
      return null;
    }
  }

  /** The link to try after "failed" did not work, asking for new links if needed. */
  private async freshLink(segmentId: string, failed: string): Promise<string | null> {
    const link = () => this.episode.segments.find((segment) => segment.id === segmentId)?.audioUrl ?? null;
    // Another download may already have brought new links while this one was failing.
    if (link() === failed && !this.disposed) {
      this.refreshing ??= this.options
        .refresh()
        .then(
          (episode) => {
            this.adopt(episode);
            return true;
          },
          () => false,
        )
        .finally(() => {
          this.refreshing = null;
        });
      if (!(await this.refreshing)) return null;
    }
    return link();
  }

  /** Takes the new links from a fresh copy of the episode that is loaded. */
  private adopt(episode: Episode): void {
    if (!this.isLoaded(episode)) return;
    // An equal copy changes nothing. Screens that build a new object on every render
    // would otherwise be told to render again, for ever.
    if (sameParts(episode, this.episode)) return;
    // Parts that had no audio before are worth loading now.
    const arrived = episode.segments.flatMap((segment, index) =>
      segment.audioUrl !== null && this.episode.segments[index]?.audioUrl === null ? [index] : [],
    );
    this.episode = episode;
    for (const index of arrived) {
      this.clips.delete(index);
      // The words already on screen stay until the part is left.
      if (index !== this.current?.index) this.measured.delete(index);
    }
    // Line the next part up again if it was waiting as text.
    if (this.current && this.queued && arrived.includes(this.queued.index)) {
      this.queued = null;
      void this.queueNext(this.current);
    }
    this.emit();
  }

  private isLoaded(episode: Episode): boolean {
    return episode.id === this.episode.id && episode.language === this.episode.language;
  }

  // -------------------------------------------------------------------------
  // Scheduling
  // -------------------------------------------------------------------------

  /** Makes "index" the current part, starting at "at" or as soon as it has loaded. */
  private async startFrom(index: number, at: number): Promise<void> {
    const generation = this.generation;
    this.index = index;
    this.current = null;
    this.emit();
    const wanted = this.load(index);
    // Fetch the following part alongside this one, so there is no gap between them.
    if (index + 1 < this.episode.segments.length) void this.load(index + 1);
    const clip = await wanted;
    if (generation !== this.generation) return;
    this.current = this.schedule(index, clip, at);
    this.emit();
    void this.queueNext(this.current);
  }

  private schedule(index: number, clip: Clip, at: number, fadeIn = false): Scheduled {
    const context = this.context!;
    const segment = this.episode.segments[index]!;
    const startAt = Math.max(at, context.currentTime);
    const part = { index, startAt, segment, ...measure(segment, clip) };
    if (clip && part.hasAudio) {
      const { offset, length, fadeOut } = clipWindow(segment, clip.duration);
      const source = context.createBufferSource();
      const volume = context.createGain();
      source.buffer = clip;
      source.connect(volume).connect(this.output!);
      if (fadeIn) {
        volume.gain.setValueAtTime(0, startAt);
        volume.gain.linearRampToValueAtTime(1, startAt + FADE_IN_S);
      }
      if (fadeOut > 0) {
        volume.gain.setValueAtTime(1, startAt + length - fadeOut);
        volume.gain.linearRampToValueAtTime(0, startAt + length);
      }
      source.start(startAt, offset, length);
      this.sources.add(source);
      source.onended = () => void this.sources.delete(source);
    }
    return part;
  }

  /** Loads the following part while this one plays, and lines it up on the audio clock. */
  private async queueNext(current: Scheduled): Promise<void> {
    const index = current.index + 1;
    const segment = this.episode.segments[index];
    if (!segment) return;
    const generation = this.generation;
    const clip = await this.load(index);
    if (generation !== this.generation) return;
    const gap = gapSeconds(current, { segment, ...measure(segment, clip) });
    this.queued = this.schedule(index, clip, current.startAt + current.seconds + gap, gap < 0);
    this.tick();
  }

  /** Moves on when the audio clock says so. */
  private tick = (): void => {
    const context = this.context;
    if (!context || this.ended) return;
    const now = context.currentTime;
    if (this.queued && now >= this.queued.startAt) {
      this.current = this.queued;
      this.queued = null;
      this.index = this.current.index;
      void this.queueNext(this.current);
    } else if (this.current && this.isLast(this.current) && now >= this.current.startAt + this.current.seconds) {
      return this.finish();
    }
    this.emit();
  };

  private isLast(part: Scheduled): boolean {
    return part.index === this.episode.segments.length - 1;
  }

  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------

  private state(): PlayerState {
    if (!this.started) return "idle";
    if (this.ended) return "ended";
    if (this.interrupted) return "interrupted";
    if (this.paused) return "paused";
    return this.isWaiting() ? "loading" : "playing";
  }

  /** True while the next thing to be heard has not arrived yet. */
  private isWaiting(): boolean {
    const part = this.current;
    if (!part) return true;
    if (this.queued || this.isLast(part)) return false;
    return this.context!.currentTime >= part.startAt + part.seconds;
  }

  /** Seconds into the current part. */
  private elapsed(): number {
    if (!this.current || !this.context) return 0;
    return Math.min(this.current.seconds, Math.max(0, this.context.currentTime - this.current.startAt));
  }

  private read(): PlayerSnapshot {
    const { segments } = this.episode;
    const segment = segments[this.index] ?? null;
    const { starts, total } = buildTimeline(segments, this.measured);
    const position = this.ended ? total : (starts[this.index] ?? 0) + this.elapsed();
    const hasAudio = this.measured.get(this.index)?.hasAudio ?? segment?.audioUrl != null;
    return {
      state: this.state(),
      index: this.index,
      segment,
      isTextOnly: segment !== null && !hasAudio,
      positionMs: Math.round(position * 1000),
      durationMs: Math.round(total * 1000),
    };
  }

  /** The timer only runs while there is something to move on to. */
  private syncTicker(state: PlayerState): void {
    if (state === "playing" || state === "loading") {
      this.ticker ??= setInterval(this.tick, TICK_MS);
    } else {
      clearInterval(this.ticker);
      this.ticker = undefined;
    }
  }

  /** Publishes a new snapshot, but only when something a screen shows has changed. */
  private emit(): void {
    const next = this.read();
    this.syncTicker(next.state);
    const last = this.snapshot;
    const changed =
      next.state !== last.state ||
      next.index !== last.index ||
      next.segment !== last.segment ||
      next.isTextOnly !== last.isTextOnly ||
      next.durationMs !== last.durationMs ||
      Math.abs(next.positionMs - last.positionMs) >= POSITION_STEP_MS;
    if (!changed) return;
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
  }
}

const sameParts = (a: Episode, b: Episode) => JSON.stringify(a.segments) === JSON.stringify(b.segments);

/** Without this an iPhone with its silent switch on plays Web Audio without any sound. */
function claimSpeaker(): void {
  if (typeof navigator === "undefined") return;
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = "playback";
}

/** How long a part really lasts, once its audio has arrived or is known to be missing. */
function measure(segment: Segment, clip: Clip): { seconds: number; hasAudio: boolean } {
  const length = clip ? clipWindow(segment, clip.duration).length : 0;
  return length > 0
    ? { seconds: length, hasAudio: true }
    : { seconds: readingSeconds(segment.text), hasAudio: false };
}
