/**
 * A talk with the host is a conversation, and a note is not. This keeps what the person said while the host was
 * listening, and leaves out the host, the long pauses and the "yes, put it on" at the end. It is their real voice, untouched.
 */
export const HZ = 16_000;
const FRAME = HZ / 100, /** Softer than this is the room, not a voice. */ LOUD = 0.012 * 32768, EDGE = 25, BREATH = 70, GAP = Math.round(HZ * 0.3);
/** How much is remembered from the time when the host seemed to be speaking still, and how long its echo can last. */
const EARLY = HZ * 3, ECHO = HZ / 4, /** The host stops about this long after somebody speaks over it. */ OVER = HZ * 1.2;
/** Shorter turns are a yes, a no or a hello. */
const SHORTEST = 120, /** Saaras listens to 30 seconds at most. */ LONGEST = HZ * 29;

export type Who = "host" | "me";

const isLoud = (frame: Int16Array) => { let sum = 0; for (const s of frame) sum += s * s; return Math.sqrt(sum / frame.length) > LOUD; };

/** One turn without the silence around it, and with long pauses cut to a breath. Null when it was too short to be a story. */
function tidy(sound: Int16Array): { sound: Int16Array; spoken: number } {
  const frames: Int16Array[] = [], loud: number[] = [];
  for (let at = 0; at + FRAME <= sound.length; at += FRAME) { const frame = sound.subarray(at, at + FRAME); if (isLoud(frame)) loud.push(frames.length); frames.push(frame); }
  const keep: Int16Array[] = [];
  let next = Math.max(0, (loud[0] ?? 0) - EDGE);
  for (const n of loud) {
    if (n - next > BREATH) { keep.push(...frames.slice(next, next + BREATH / 2)); next = n - BREATH / 2; }
    keep.push(...frames.slice(next, n + 1));
    next = n + 1;
  }
  if (loud.length) keep.push(...frames.slice(next, next + EDGE));
  return { sound: join(keep), spoken: loud.length };
}
function join(parts: Int16Array[], gap = 0): Int16Array {
  const whole = new Int16Array(parts.reduce((sum, part) => sum + part.length, 0) + gap * Math.max(0, parts.length - 1));
  let at = 0;
  for (const part of parts) { whole.set(part, at); at += part.length + gap; }
  return whole;
}

export function keepVoice() {
  const turns: Int16Array[][] = [];
  let who: Who = "host", early: Int16Array[] = [], since = -ECHO;
  return {
    /**
     * Whose turn it is now. Say "host" again for every sound the host makes: whatever the microphone hears after the last one
     * may already be the answer. When the person spoke over the host, the start of it came before that.
     */
    turn(next: Who, spokeOver = false) {
      if (next === "me" && who === "host") {
        const heard = join(early), from = Math.max(0, heard.length - (spokeOver ? OVER : Math.max(0, since)));
        turns.push([heard.slice(from)]);
      }
      if (next === "host") since = -ECHO;
      if (next !== who) early = [];
      who = next;
    },
    /** One piece from the microphone: 16 bits a sample, low byte first. It is copied, because the caller may use its memory again. */
    hear(bytes: Uint8Array) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), piece = new Int16Array(bytes.byteLength >> 1);
      for (let i = 0; i < piece.length; i++) piece[i] = view.getInt16(i * 2, true);
      if (who === "me") { turns.at(-1)!.push(piece); return; }
      early.push(piece);
      since += piece.length;
      for (let kept = early.reduce((sum, part) => sum + part.length, 0); kept - early[0]!.length >= EARLY; ) kept -= early.shift()!.length;
    },
    /** What goes on the show, or null when nothing was said. */
    story(): Int16Array | null {
      const spoken = turns.map((turn) => tidy(join(turn))).filter((turn) => turn.spoken > 0);
      // The host asks twice, then says the message back. The last turn is only the answer to "can it go on the show?"
      const said = (spoken.length > 2 ? spoken.slice(0, -1) : spoken).filter((turn) => turn.spoken >= SHORTEST);
      return said.length ? join(said.map((turn) => turn.sound), GAP).slice(0, LONGEST) : null;
    },
  };
}
