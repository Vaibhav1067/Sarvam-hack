/**
 * The cassette while it moves, as a solid thing. React Native has no 3D scene, so the body is a stack of thin plates.
 * Each plate is turned like the faces and pushed along the tape's depth, which gives a closed edge from every side.
 */
import { memo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import type { Side } from "../lib/family";
import type { Pose } from "./motion";
import type { Reels } from "./reels";
import { Art } from "./art";
import { RATIO, Tape, type Label } from "./tape";

const FAR = 1300;
/** From one bevel over the ribbed half and the dark seam to the other. */
const PLATES = ["#6D677D", "#4B465A", "#3B3648", "#393446", "#363142", "#2E2A38", "#0B090F", "#2E2A38", "#363142", "#393446", "#3B3648", "#4B465A", "#6D677D"];
const RAD = Math.PI / 180;

/** Puts a plate that lies `z` in front of the tape's middle in its place. */
function place(q: Pose, z: number, thick: number, turn: number, lean = q.rz) {
  "worklet";
  const ry = q.ry * RAD, rx = q.rx * RAD, cos = Math.cos(ry);
  const deep = -(thick / 2) * q.s + q.s * z * cos * Math.cos(rx), k = FAR / (FAR - deep);
  return [
    { translateX: q.x + k * q.s * z * Math.sin(ry) }, { translateY: q.y - k * q.s * z * cos * Math.sin(rx) },
    { perspective: FAR }, { scale: q.s * k }, { rotateX: `${q.rx}deg` }, { rotateY: `${turn}deg` }, { rotateZ: `${lean}deg` },
  ];
}

/**
 * An iPhone sorts tilted layers that lie side by side by their depth, not by the order they are written in. The front plate
 * and the picture on it have the same depth, so the grey plate could win. A plain box around each one flattens it first,
 * and flat boxes keep their order.
 */
export const Flat = ({ children }: { children: ReactNode }) => <View collapsable={false} pointerEvents="none" style={StyleSheet.absoluteFill}>{children}</View>;

const Plate = memo(function Plate({ i, color, width, thick, pose }: { i: number; color: string; width: number; thick: number; pose: SharedValue<Pose> }) {
  const style = useAnimatedStyle(() => {
    const q = pose.value, facing = Math.cos(q.ry * RAD) >= 0 ? 1 : -1;
    // Exactly side-on a flat plate would vanish, so it always keeps a sliver of its face.
    const off = q.ry - 90, turn = Math.abs(off) < 1 ? 90 + (off < 0 ? -1 : 1) : q.ry;
    return { transform: place(q, facing * (i / (PLATES.length - 1) - 0.5) * thick, thick, turn) };
  });
  const k = width / 344;
  return <Flat><Animated.View style={[StyleSheet.absoluteFill, { left: k, right: k, borderRadius: 16 * k, backgroundColor: color, boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)" }, style]} /></Flat>;
});

function Side3({ back, width, thick, pose, label, side, reels, pin }: { back: boolean; width: number; thick: number; pose: SharedValue<Pose>; label: Label; side: Side; reels: Reels; pin?: SharedValue<number> }) {
  const k = width / 344;
  const style = useAnimatedStyle(() => {
    const q = pose.value, seen = Math.cos(q.ry * RAD) * (back ? -1 : 1);
    return { opacity: seen > 0.012 ? 1 : 0, transform: place(q, (back ? -0.5 : 0.5) * thick, thick, q.ry - (back ? 180 : 0), back ? -q.rz : q.rz) };
  });
  const shade = useAnimatedStyle(() => ({ opacity: 0.5 - 0.5 * Math.pow(Math.max(0, Math.cos(pose.value.ry * RAD) * (back ? -1 : 1)), 0.7) }));
  /** One soft band of light that slides over the window as it turns. Nothing flashes. */
  const glint = useAnimatedStyle(() => {
    const a = pose.value.ry - (back ? 180 : 0);
    return { opacity: Math.min(1, Math.abs(a) / 12) * 0.5, transform: [{ translateX: (a < 0 ? 1 : -1) * (Math.abs(a) - 40) * 4.2 * k }, { skewX: "-27deg" }] };
  });
  return (
    <Flat><Animated.View style={[StyleSheet.absoluteFill, style]}>
      <Tape width={width} label={label} side={side} reels={reels} pin={pin} />
      <View style={{ position: "absolute", left: 89 * k, top: 91 * k, width: 166 * k, height: 46 * k, borderRadius: 8 * k, overflow: "hidden" }}>
        <Animated.View style={[{ position: "absolute", left: 45 * k, width: 76 * k, top: 0, bottom: 0 }, glint]}>
          <LinearGradient colors={["rgba(255,255,255,0)", "rgba(255,255,255,0.8)", "rgba(255,255,255,0)"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flex: 1 }} />
        </Animated.View>
      </View>
      <Animated.View style={[StyleSheet.absoluteFill, { left: k, right: k, borderRadius: 16 * k, backgroundColor: "#000000" }, shade]} />
    </Animated.View></Flat>
  );
}

/** What the tape throws on whatever is behind it. The higher it is lifted, the further away and the stronger. */
export const Shadow = memo(function Shadow({ width, at }: { width: number; at: SharedValue<Pose> }) {
  const height = width * RATIO;
  const style = useAnimatedStyle(() => {
    const { x, y, s, lift, ry, rz } = at.value;
    return {
      opacity: 0.62 * lift,
      transform: [{ translateX: x + 8 * lift }, { translateY: y + 16 + 22 * lift }, { scale: s * 0.93 }, { rotateZ: `${rz}deg` }, { scaleX: 0.16 + 0.84 * Math.abs(Math.cos(ry * RAD)) }],
    };
  });
  // The picture is 420 by 300, with the tape taking up 320 by 200 of it.
  return <Flat><Animated.View style={[{ position: "absolute", left: (-50 / 320) * width, top: (-50 / 200) * height, width: (420 / 320) * width, height: (300 / 200) * height }, style]}><Art name="shadow" style={StyleSheet.absoluteFill} /></Animated.View></Flat>;
});

type Props = { width: number; label: Label; side: Side; reels: Reels; pose: SharedValue<Pose>; pin?: SharedValue<number>; shown: SharedValue<boolean> };
export const Solid = memo(function Solid({ width, label, side, reels, pose, pin, shown }: Props) {
  const height = width * RATIO, thick = (30 * width) / 344;
  const visible = useAnimatedStyle(() => ({ opacity: shown.value ? 1 : 0 }));
  return (
    <Animated.View pointerEvents="none" aria-hidden style={[{ width, height }, visible]}>
      <Shadow width={width} at={pose} />
      {PLATES.map((color, i) => <Plate key={i} i={i} color={color} width={width} thick={thick} pose={pose} />)}
      <Side3 back={false} width={width} thick={thick} pose={pose} label={label} side={side} reels={reels} pin={pin} />
      <Side3 back width={width} thick={thick} pose={pose} label={label} side={side === "A" ? "B" : "A"} reels={reels} pin={pin} />
    </Animated.View>
  );
});
