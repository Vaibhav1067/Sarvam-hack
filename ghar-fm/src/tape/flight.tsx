/** Takes a tape off the page and flies it to the player, which takes it in behind its glass. */
import { router } from "expo-router";
import { useEffect, useMemo, useSyncExternalStore } from "react";
import { StyleSheet, View } from "react-native";
import { Easing, useAnimatedReaction, useDerivedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { onTwoLines, type Show } from "../lib/family";
import { feel } from "../lib/feel";
import { newestShow, useStore } from "../lib/store";
import { aboveOf, FLY_MS, flyPose, HAND, LOAD, LOAD_MS, M, REST, rest, run, SHUT } from "./motion";
import { useReels } from "./reels";
import { Solid } from "./solid";
import { useStand, type Stand } from "./stand";
import { RATIO, type Label } from "./tape";
import type { Lang } from "../lib/languages";
import { tr, useWords } from "../lib/words";

/** `_in` is the language the words are in, for whoever remembers a label until that changes. */
export const labelOf = (show: Pick<Show, "no" | "date" | "title">, _in?: Lang): Label => ({ lines: onTwoLines(tr(show.title)), show: `Ghar FM, show ${show.no}`, date: show.date });
/** The middle of the tape once it is in the player. The flight has to know it before that screen exists. */
const middleOf = ({ left, w, deck, u, skin }: Stand) => ({ x: left + w / 2 + (skin.seat.x - 175) * u, y: deck + skin.seat.y * u });

/** The tape that flies, once one has flown. Before that the layer holds the newest one ready. */
let picked: Show | null = null;
const watchers = new Set<() => void>();
const pick = (next: Show) => { picked = next; watchers.forEach((tell) => tell()); };

let token = 0;
let landing: Promise<void> | null = null;
let arrived: (() => void) | null = null;
const later = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

/** The player calls this when it is on the screen. The answer comes when its tape is in. */
export function playerReady(): Promise<void> {
  arrived?.();
  arrived = null;
  return landing ?? Promise.resolve();
}
/** Stops a movement half way, when somebody leaves the screen. */
export function stopFlight() {
  token++;
  landing = null;
  arrived = null;
  rest();
}

type Rect = { x: number; y: number; width: number; height: number };
export function flyIn(show: Show, box: Rect, stand: Stand): Promise<void> {
  return (landing ??= load(show, box, stand));
}
async function load(show: Show, box: Rect, stand: Stand) {
  const mine = ++token, gone = () => mine !== token;
  if (!drawn || drawn !== show) {
    pick(show);
    await frame();
    await frame();
    if (gone()) return;
  }
  const { u, skin } = stand, to = middleOf(stand);
  M.u.value = u;
  M.above.value = aboveOf(skin.seat.y);
  M.far.value = stand.h - stand.deck + 24 + skin.over * u;
  M.from.value = { x: box.x + box.width / 2 - to.x, y: box.y + box.height / 2 - to.y, s: box.width / (skin.seat.w * u) };
  M.load.value = 0;
  M.fly.value = 0;
  M.phase.value = LOAD;
  // The tape leaves at once. The next screen is made while it is in the air.
  M.fly.value = withTiming(1, { duration: FLY_MS, easing: Easing.linear });
  const here = new Promise<void>((done) => { arrived = done; }), soonest = later(200);
  router.push({ pathname: "/listen", params: { show: show.id, fly: "1" } });
  await Promise.race([here, later(6000)]);
  // The old page fades out first, so that the player does not come up through it.
  await Promise.all([soonest, later(110)]);
  if (gone()) return;
  await run(M.load, 1, LOAD_MS);
  if (gone()) return;
  M.phase.value = REST;
  landing = null;
}

/** The tape the layer has on the screen by now. */
let drawn: Show | null = null;
const click = () => feel.door();

/**
 * Lies above every screen and shows nothing unless a tape is on its way. The tape is always there, because building it
 * takes a moment, and that moment would come right after somebody pressed play.
 */
export function FlightLayer() {
  const newest = useStore(newestShow), show = useSyncExternalStore((tell) => (watchers.add(tell), () => watchers.delete(tell)), () => picked, () => null) ?? newest;
  const stand = useStand(), to = middleOf(stand), reels = useReels(0), wide = stand.skin.seat.w * stand.u, words = useWords(), label = useMemo(() => labelOf(show, words), [show, words]);
  useEffect(() => { drawn = show; }, [show]);
  // Once the player has the tape, this one stands still and costs nothing.
  const clock = useDerivedValue(() => Math.min(HAND, M.load.value));
  const now = useDerivedValue(() => flyPose(M.fly.value, clock.value, M.from.value, M.u.value, M.above.value));
  const shown = useDerivedValue(() => M.phase.value === LOAD && M.load.value < HAND);
  // One click, at the moment the glass falls shut.
  useAnimatedReaction(() => M.phase.value === LOAD && M.load.value >= SHUT - 0.012, (is, was) => { if (is && was === false) scheduleOnRN(click); });
  return (
    <View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { zIndex: 50 }]}>
      <View style={{ position: "absolute", left: to.x - wide / 2, top: to.y - (wide * RATIO) / 2 }}>
        <Solid width={wide} label={label} side="A" reels={reels} pose={now} shown={shown} />
      </View>
    </View>
  );
}
