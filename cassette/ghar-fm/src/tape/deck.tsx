/** The cassette player: one of the bodies you can choose from, with a live tape, door, lamp, counter and four real keys. */
import { memo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, type SharedValue } from "react-native-reanimated";
import Svg, { Circle, Path } from "react-native-svg";
import type { Side } from "../lib/family";
import { Art } from "./art";
import { Key, type KeyDef } from "./key";
import { aboveOf, EYE, FLIP, flipPose, glassAt, HAND, leanAt, liftAt, LOAD, M, playerAt, sizeAt, tapeAt, type Pose } from "./motion";
import type { Reels } from "./reels";
import type { Skin } from "./skins";
import { Flat, Shadow, Solid } from "./solid";
import { RATIO, Reel, Tape, type Label } from "./tape";

/** The tape being turned over in front of the open door. Only made once it is needed, for it is many layers thick. */
function Flipping({ u, width, label, side, reels }: { u: number; width: number; label: Label; side: Side; reels: Reels }) {
  const now = useDerivedValue(() => flipPose(M.phase.value === FLIP ? M.k.value : 0, u));
  const pin = useDerivedValue(() => Math.max(0, 1 - now.value.lift * 7)), shown = useDerivedValue(() => M.phase.value === FLIP);
  return <Solid width={width} label={label} side={side} reels={reels} pose={now} pin={pin} shown={shown} />;
}

/** A toothed wheel you can see through the clear player. It turns while the tape runs. */
const Gear = memo(function Gear({ x, y, r, teeth, color, times, angle, u }: { x: number; y: number; r: number; teeth: number; color: string; times: number; angle: SharedValue<number>; u: number }) {
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value * times}deg` }] }));
  const rim = Array.from({ length: teeth * 2 }, (_, i) => [i, i + 1].map((j) => { const a = (j * Math.PI) / teeth, far = i % 2 ? r : r * 0.84; return `${(r + 1 + far * Math.cos(a)).toFixed(2)} ${(r + 1 + far * Math.sin(a)).toFixed(2)}`; }).join("L")).join("L");
  const size = 2 * r + 2;
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: (x - r - 1) * u, top: (y - r - 1) * u, width: size * u, height: size * u }, turn]}>
      <Svg width={size * u} height={size * u} viewBox={`0 0 ${size} ${size}`}>
        <Path d={`M${rim}Z`} fill={color} stroke="#A9ADBB" strokeWidth={0.8} /><Circle cx={r + 1} cy={r + 1} r={r * 0.5} fill="none" stroke="#C3C6D1" strokeWidth={2} strokeDasharray={[r * 0.62, r * 0.165]} /><Circle cx={r + 1} cy={r + 1} r={r * 0.18} fill="#7C8090" />
      </Svg>
    </Animated.View>
  );
});

/** The dark window of the slim player. Only the reels show through it, and they come and go with the tape. */
function Reelage({ u, reels, at, pin }: { u: number; reels: Reels; at: SharedValue<Pose>; pin: SharedValue<number> }) {
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: at.value.y }] }));
  return (
    <View style={{ position: "absolute", left: 11 * u, top: 13 * u, width: 300 * u, height: 166 * u, borderRadius: 83 * u, overflow: "hidden", backgroundColor: "#19151D" }}>
      <Art name="long-glass" style={{ position: "absolute", left: 0, top: 0, width: 300 * u, height: 166 * u }} />
      <Animated.View style={[StyleSheet.absoluteFill, move]}>{([0, 1] as const).map((side) => <Reel key={side} side={side} k={0.95 * u} from={{ x: 13.95, y: 23 }} reels={reels} pin={pin} />)}</Animated.View>
    </View>
  );
}

type Props = { skin: Skin; u: number; label: Label; side: Side; reels: Reels; keys: KeyDef[]; strip: ReactNode; /** This player takes the tape in and turns it over. */ flights?: boolean; /** The side that lies in front when the tape is next turned over. Without it, it can't be turned over yet. */ flips?: Side };
export const Deck = memo(function Deck({ skin, u, label, side, reels, keys, strip, flights = true, flips }: Props) {
  const { seat, lid } = skin, wide = seat.w * u, above = aboveOf(seat.y), place = { position: "absolute" as const, left: seat.x * u - wide / 2, top: seat.y * u - (wide * RATIO) / 2 };
  const at = useDerivedValue<Pose>(() => {
    const load = flights && M.phase.value === LOAD ? M.load.value : 1;
    return { x: 0, y: tapeAt(load, u, above), s: sizeAt(load), rx: 0, ry: 0, rz: 0, lift: liftAt(load) };
  });
  const pin = useDerivedValue(() => Math.max(0, 1 - at.value.lift * 7));
  /** Where the reels are when the tape itself is hidden: also while it is turned over. */
  const reel = useDerivedValue<Pose>(() => (flights && M.phase.value === FLIP ? flipPose(M.k.value, u) : at.value));
  // It is one tape all the way in, in front of the body and behind the door, so nothing can cut it off or swap it.
  const tape = useAnimatedStyle(() => ({ opacity: flights && (M.phase.value === FLIP || (M.phase.value === LOAD && M.load.value < HAND)) ? 0 : 1 }));
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: at.value.y }, { scale: at.value.s }] }));
  const lean = useAnimatedStyle(() => ({ transform: [{ perspective: EYE }, { rotateX: `${flights && M.phase.value === LOAD ? -leanAt(M.load.value) : 0}deg` }] }));
  // To be turned over the tape comes out in front of the door, so then the door opens all the way.
  const swing = useAnimatedStyle(() => {
    const load = flights && M.phase.value === LOAD;
    return { transform: [{ perspective: load ? EYE : 1000 }, { rotateX: `${load ? -glassAt(M.load.value) : flights ? -64 * M.door.value : 0}deg` }] };
  });
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: flights && M.phase.value === LOAD ? playerAt(M.load.value, M.far.value, u) : 0 }] }));
  return (
    <Animated.View style={[{ width: 350 * u, height: 372 * u }, body]}>
      {/* The picture is larger than the player, for its shadow and for what sticks out. */}
      <Art name={`${skin.id}-body`} style={{ position: "absolute", left: -30 * u, top: -44 * u, width: 410 * u, height: 480 * u }} />
      {skin.id === "clear" ? <><Gear x={174} y={290} r={13} teeth={11} color="#F78FB4" times={-3} angle={reels.left} u={u} /><Gear x={290} y={284} r={22} teeth={18} color="#FFFFFF" times={-2} angle={reels.right} u={u} /></> : null}
      {strip}
      {keys.map((def, i) => <Key key={def.id} def={def} skin={skin} i={i} u={u} />)}
      <Animated.View pointerEvents="none" style={[place, tape]}>
        {flights ? <Shadow width={wide} at={at} /> : null}
        <Animated.View style={move}><Animated.View style={[{ transformOrigin: "50% 100%" }, lean]}><Tape width={wide} label={label} side={side} reels={reels} pin={pin} /></Animated.View></Animated.View>
      </Animated.View>
      {/* Taken out to be turned over. */}
      {flips ? <View pointerEvents="none" style={place}><Flipping u={u} width={wide} label={label} side={flips} reels={reels} /></View> : null}
      {/* The door swings in its own box, so that an iPhone never puts the tape or the body in front of it. */}
      <Flat><Animated.View style={[{ position: "absolute", left: lid.x * u, top: lid.y * u, width: lid.w * u, height: lid.h * u, transformOrigin: "50% 100%" }, swing]}>
        {skin.id === "long" ? <Reelage u={u} reels={reels} at={reel} pin={pin} /> : null}
        <Art name={`${skin.id}-lid`} style={{ position: "absolute", left: 0, top: 0, width: lid.w * u, height: lid.h * u }} />
      </Animated.View></Flat>
    </Animated.View>
  );
});
