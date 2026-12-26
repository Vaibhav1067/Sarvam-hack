/** A stage microphone. It lights up from below as loud as you really are, and a tap on it starts or stops the recording. */
import { memo, useId } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from "react-native-svg";
import { Press } from "./kit";

const W = 104, H = 124;
/** The head of the mic, and the slots in its grille. */
const HEAD = { x: 28, y: 10, w: 48, h: 72, r: 24 }, SLOTS = [22, 30, 38, 54, 62, 70];
const wide = (y: number) => { const d = Math.max(0, HEAD.r - Math.min(y - HEAD.y, HEAD.y + HEAD.h - y)); return Math.sqrt(HEAD.r ** 2 - d ** 2) - 5; };

const Head = memo(function Head({ lit }: { lit?: boolean }) {
  const id = `mic${useId().replace(/\W/g, "")}`, [a, b, c, slot, band] = lit ? ["#FF8FB4", "#F0417F", "#B8174F", "#FFE3EC", "#8E0F3C"] : ["#FFFFFF", "#D5D3DE", "#8E8A9C", "#3A3546", "#4A1026"];
  return (
    <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
      <Defs><LinearGradient id={id} x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={b} /><Stop offset="0.3" stopColor={a} /><Stop offset="0.7" stopColor={b} /><Stop offset="1" stopColor={c} /></LinearGradient></Defs>
      <Rect x={HEAD.x} y={HEAD.y} width={HEAD.w} height={HEAD.h} rx={HEAD.r} fill={`url(#${id})`} stroke={c} strokeWidth={1} />
      {SLOTS.map((y) => <Path key={y} d={`M${52 - wide(y)} ${y}H${52 + wide(y)}`} stroke={slot} strokeWidth={3.6} strokeLinecap="round" />)}
      <Rect x={HEAD.x - 1} y={42.5} width={HEAD.w + 2} height={7} rx={2} fill={band} />
      <Path d="M36 28Q37 18 45 14.500" fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
});

export function Mic({ level, on, onPress }: { level: SharedValue<number>; on: boolean; onPress: () => void }) {
  const fill = useAnimatedStyle(() => ({ height: H - HEAD.y - HEAD.h + HEAD.h * level.value }));
  const near = useAnimatedStyle(() => ({ transform: [{ scale: 0.82 + level.value * 0.18 }] }));
  const far = useAnimatedStyle(() => ({ opacity: level.value, transform: [{ scale: 0.8 + level.value * 0.36 }] }));
  const ring = { position: "absolute" as const, left: 1, top: -5, width: 102, height: 102, borderRadius: 51 };
  return (
    <Press onPress={onPress} accessibilityLabel={on ? "Stop recording" : "Start recording"} style={{ width: W, height: H }}>
      <View pointerEvents="none" style={{ width: W, height: H }}>
        <Animated.View style={[ring, { backgroundColor: "rgba(240,65,127,0.14)" }, far]} />
        <Animated.View style={[ring, { backgroundColor: on ? "#FFC2D6" : "#FFD6E3" }, near]} />
        {/* The fork that holds it, its stem and its foot. */}
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFill}>
          <Path d="M20 50V56A32 32 0 0 0 84 56V50" fill="none" stroke="#3B0F22" strokeWidth={5} strokeLinecap="round" />
          <Path d="M52 88V112" stroke="#3B0F22" strokeWidth={7} /><Rect x={27} y={110} width={50} height={10} rx={5} fill="#3B0F22" /><Path d="M33 112.500H71" stroke="#8A4A64" strokeWidth={1.4} strokeLinecap="round" />
        </Svg>
        <View style={StyleSheet.absoluteFill}><Head /></View>
        <Animated.View style={[{ position: "absolute", left: 0, bottom: 0, width: W, overflow: "hidden" }, fill]}><View style={{ position: "absolute", left: 0, bottom: 0, width: W, height: H }}><Head lit /></View></Animated.View>
      </View>
    </Press>
  );
}
