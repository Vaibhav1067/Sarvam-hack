/**
 * The short opening of Ghar FM, made from oscillators and gain nodes alone: an old radio
 * tuning in, then a four note motif of our own as the station settles.
 */

export const JINGLE_SECONDS = 2.8;

/** The overall level. Voices play at 1, so this sits well underneath them. */
const LEVEL = 0.25;

const MOTIF: readonly { at: number; hz: number; seconds: number }[] = [
  { at: 1.05, hz: 293.66, seconds: 0.5 }, // D4
  { at: 1.35, hz: 440, seconds: 0.5 }, // A4
  { at: 1.65, hz: 369.99, seconds: 0.5 }, // F#4
  { at: 1.95, hz: 493.88, seconds: 0.8 }, // B4
];

export function playJingle(context: AudioContext, destination: AudioNode, at: number): { stop: () => void } {
  const master = context.createGain();
  master.gain.value = LEVEL;
  master.connect(destination);
  const oscillators: OscillatorNode[] = [];

  function oscillator(type: OscillatorType, hz: number, from: number, to: number) {
    const node = context.createOscillator();
    node.type = type;
    node.frequency.setValueAtTime(hz, at + from);
    node.start(at + from);
    node.stop(at + to);
    oscillators.push(node);
    return node;
  }

  /** A gain that rises from silence, holds, and fades out again. */
  function envelope(from: number, to: number, peak: number, attack: number) {
    const node = context.createGain();
    node.gain.setValueAtTime(0, at + from);
    node.gain.linearRampToValueAtTime(peak, at + from + attack);
    node.gain.setValueAtTime(peak, at + Math.max(from + attack, to - 0.4));
    node.gain.linearRampToValueAtTime(0, at + to);
    node.connect(master);
    return node;
  }

  function depth(amount: number, target: AudioParam) {
    const node = context.createGain();
    node.gain.value = amount;
    node.connect(target);
    return node;
  }

  // Static: a carrier shaken so fast by two other oscillators that it turns into hiss,
  // swept up and back down like a tuning dial.
  const carrier = oscillator("sine", 500, 0, 1.2);
  carrier.frequency.linearRampToValueAtTime(2200, at + 0.5);
  carrier.frequency.linearRampToValueAtTime(700, at + 1.2);
  const shake = oscillator("sawtooth", 1867, 0, 1.2);
  shake.connect(depth(2600, carrier.frequency));
  oscillator("square", 137, 0, 1.2).connect(depth(700, shake.frequency));
  carrier.connect(envelope(0, 1.2, 0.2, 0.15));

  // The whistle that slides down and comes to rest on the station.
  const whistle = oscillator("sine", 1800, 0.2, 1.2);
  whistle.frequency.exponentialRampToValueAtTime(587.33, at + 1);
  whistle.connect(envelope(0.2, 1.2, 0.12, 0.2));

  for (const note of MOTIF) {
    const end = note.at + note.seconds;
    oscillator("triangle", note.hz, note.at, end).connect(envelope(note.at, end, 0.6, 0.03));
    // A quiet octave below gives the warmth of a small wooden radio.
    oscillator("sine", note.hz / 2, note.at, end).connect(envelope(note.at, end, 0.3, 0.05));
  }

  return {
    stop() {
      for (const node of oscillators) node.stop(context.currentTime);
      master.disconnect();
    },
  };
}
