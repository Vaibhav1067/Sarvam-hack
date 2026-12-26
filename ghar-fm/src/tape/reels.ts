/**
 * How a cassette runs. The tape leaves the left reel, passes the head along the bottom edge and is pulled at one
 * steady speed onto the right reel. So each reel turns at speed / radius: the fuller it is, the slower it goes.
 * Both turn anticlockwise. Lengths are in the units of the tape drawing, which is 344 wide.
 */
import { useMemo } from "react";
import { makeMutable, useFrameCallback, type SharedValue } from "react-native-reanimated";

export const HUB = 20, FULL = 55, SPEED = 104;

export type Reels = {
  /** How much has run onto the right reel, from 0 to 1. */
  p: SharedValue<number>;
  /** The angle of each reel, in degrees. */
  left: SharedValue<number>;
  right: SharedValue<number>;
  /** 1 is playing speed. Negative winds back. */
  speed: SharedValue<number>;
  aim: SharedValue<number>;
};

export const radius = (p: number, side: 0 | 1) => {
  "worklet";
  const moved = (FULL * FULL - HUB * HUB) * Math.max(0, Math.min(1, p));
  return Math.sqrt(side === 0 ? FULL * FULL - moved : HUB * HUB + moved);
};

export function useReels(p = 0): Reels {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only where the tape starts
  return useMemo(() => ({ p: makeMutable(p), aim: makeMutable(p), left: makeMutable(12), right: makeMutable(38), speed: makeMutable(0) }), []);
}

/** Turns the reels on every frame. Used once, by the screen that owns the player. */
export function useRun(reels: Reels) {
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(0.05, (timeSincePreviousFrame ?? 16) / 1000), run = SPEED * dt * reels.speed.value;
    if (run) {
      reels.left.value = (reels.left.value - (run / radius(reels.p.value, 0)) * 57.3) % 360;
      reels.right.value = (reels.right.value - (run / radius(reels.p.value, 1)) * 57.3) % 360;
    }
    const gap = reels.aim.value - reels.p.value;
    if (Math.abs(gap) > 0.0004) reels.p.value += gap * Math.min(1, dt * 7);
  });
}
