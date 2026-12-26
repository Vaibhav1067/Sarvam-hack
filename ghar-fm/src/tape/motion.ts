/**
 * The movements of the tape. There is one tape in the world, so its movement is kept in one place: the page it leaves,
 * the layer it flies in and the player it lands in all read the same numbers.
 */
import { Easing, makeMutable, withTiming, type SharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

export type Pose = { x: number; y: number; s: number; rx: number; ry: number; rz: number; lift: number };
/** REST: the tape lies in the player. LOAD: it is on its way there. FLIP: it is being turned over in front of the player. */
export const REST = 0, LOAD = 1, FLIP = 2;

export const M = {
  phase: makeMutable(REST),
  /** From the page to its place above the player, 0 to 1. */
  fly: makeMutable(0),
  /** The one clock of the player: it comes up, takes the tape and settles, 0 to 1. Nothing waits for anything in between. */
  load: makeMutable(0),
  /** Progress of a flip, 0 to 1. */
  k: makeMutable(0),
  /** The glass door. 1 is open. */
  door: makeMutable(0),
  /** Where the tape lay on the page, measured from its place in the player. */
  from: makeMutable({ x: 0, y: 0, s: 1 }),
  /** How far down the player has to stand to be off the screen. */
  far: makeMutable(900),
  /** How far above its place the tape waits in this player. */
  above: makeMutable(231),
  u: makeMutable(1),
};

export const FLY_MS = 520, LOAD_MS = 1900;
/**
 * Moments of the load clock. UNDER: the player stands under the tape and its glass is open. HAND: from here on the tape belongs
 * to the player, just before it reaches the glass. IN: it is down. SHUT: the glass has closed. After that everything settles.
 */
export const UNDER = 0.32, HAND = 0.335, IN = 0.66, SHUT = 0.79;
/** How far above its place the tape waits. It is then clear of the player, so that the player never comes up through it. */
export const aboveOf = (middle: number) => middle + 104;
/** The player takes the tape a little lower down, so that the whole tape is on the screen before it goes in. */
const LOW = 84;
/** Outside it is nearer to you, so a little larger. */
const NEAR = 1.04;
/**
 * The glass leans open by OPEN degrees. Seen from this close its upper edge then still stands at the upper edge of the window,
 * so the tape goes in behind it at the very top. Opened any wider, the edge sinks and the tape seems to go in half way down.
 */
const OPEN = 32;
export const EYE = 800;
/** In the gap the tape leans against the glass, and the glass takes it along when it shuts. */
const LEAN = 13;

const part = (k: number, a: number, b: number) => {
  "worklet";
  const t = Math.max(0, Math.min(1, (k - a) / (b - a)));
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const mix = (a: number, b: number, k: number) => {
  "worklet";
  return a + (b - a) * k;
};

export function flipPose(k: number, u: number): Pose {
  "worklet";
  const h = part(k, 0, 0.4) - part(k, 0.6, 1), e = part(k, 0.25, 0.75);
  return { x: 0, y: -142 * u * h, s: 1 - 0.16 * h, ry: 180 * e, rx: -6 * h, rz: 3 * Math.sin(2 * Math.PI * e) * h, lift: h };
}

/** The player's distance from its place. */
export const playerAt = (load: number, far: number, u: number) => {
  "worklet";
  const up = Math.max(0, Math.min(1, load / UNDER)), rise = 1 - Math.pow(1 - up, 3);
  const thump = Math.max(0, Math.min(1, (load - SHUT + 0.01) / 0.08));
  return mix(far, LOW * u, rise) - LOW * u * part(load, SHUT, 1) + 4 * u * Math.sin(Math.PI * thump);
};
/** How far the glass has fallen shut behind the tape. */
const shutAt = (load: number) => {
  "worklet";
  const t = Math.max(0, Math.min(1, (load - IN) / (SHUT - IN)));
  return t * t;
};
/** The glass leans open while the player comes up, in degrees. */
export const glassAt = (load: number) => {
  "worklet";
  return OPEN * (part(load, 0.08, UNDER) - shutAt(load));
};
/** The tape leans the same way once it is in the gap, in degrees. */
export const leanAt = (load: number) => {
  "worklet";
  return LEAN * (part(load, HAND, IN - 0.08) - shutAt(load));
};
/** The tape's distance from its place in the player. It goes in in one movement: off at once, and soft at the end. */
export const tapeAt = (load: number, u: number, above: number) => {
  "worklet";
  const t = Math.max(0, Math.min(1, (load - UNDER) / (IN - UNDER)));
  return -above * u * Math.pow(1 - Math.pow(t, 1.4), 1.9);
};
/** How far the tape is in front of the player: 1 is outside, 0 is in its place. */
export const liftAt = (load: number) => {
  "worklet";
  return 1 - part(load, UNDER, IN);
};
export const sizeAt = (load: number) => {
  "worklet";
  return mix(1, NEAR, liftAt(load));
};
export const wordsAt = (load: number) => {
  "worklet";
  return part(load, SHUT + 0.03, 1);
};

/** The flying tape: from the page to above the player, a little tilted, and then straight and on its way in. */
export function flyPose(k: number, load: number, from: { x: number; y: number; s: number }, u: number, above: number): Pose {
  "worklet";
  const t = Math.max(0, Math.min(1, k)), e = 1 - Math.pow(1 - t, 3), tilt = e * (1 - part(load, UNDER - 0.17, UNDER));
  return {
    x: mix(from.x, 0, e), y: mix(from.y, LOW * u + tapeAt(load, u, above), e), s: mix(from.s, sizeAt(load), e),
    rx: -8 * tilt, ry: 14 * tilt, rz: -1.5 * tilt, lift: (0.5 + 0.5 * e) * liftAt(load),
  };
}

/** Runs a value to its end and tells us when it is there. Phones that ask for less motion get the end at once. */
export const run = (value: SharedValue<number>, to: number, ms: number, easing: (t: number) => number = Easing.linear) =>
  new Promise<void>((done) => {
    value.value = withTiming(to, { duration: ms, easing }, () => {
      "worklet";
      scheduleOnRN(done);
    });
  });

export function rest() {
  M.phase.value = REST;
  M.fly.value = 0;
  M.load.value = 0;
  M.k.value = 0;
  M.door.value = 0;
}
