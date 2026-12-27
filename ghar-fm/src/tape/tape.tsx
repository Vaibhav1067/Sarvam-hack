/** The cassette, seen from the front. The shell is a picture; the reels, the hubs and the handwriting are live. */
import { memo } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { G, Text as SvgText } from "react-native-svg";
import type { Side } from "../lib/family";
import { tr, useWords } from "../lib/words";
import { FONT } from "../ui/theme";
import { Art } from "./art";
import { FULL, radius, useReels, type Reels } from "./reels";

export const RATIO = 220 / 344;

export type Label = { lines: [string, string]; show: string; date: string };
/** The window in the shell, in drawing units. */
const WIN = { x: 89, y: 91, w: 166, h: 46 };
const REEL = [{ x: 115, y: 114 }, { x: 229, y: 114 }] as const;

/** `from` is the corner of the window it is seen through. */
export const Reel = memo(function Reel({ side, k, reels, pin, from = WIN }: { side: 0 | 1; k: number; reels: Reels; pin?: SharedValue<number>; from?: { x: number; y: number } }) {
  const at = REEL[side], box = (size: number) => ({ position: "absolute" as const, left: (at.x - from.x - size / 2) * k, top: (at.y - from.y - size / 2) * k, width: size * k, height: size * k });
  const pack = useAnimatedStyle(() => ({ transform: [{ scale: radius(reels.p.value, side) / FULL }] }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${side === 0 ? reels.left.value : reels.right.value}deg` }] }));
  const held = useAnimatedStyle(() => ({ opacity: pin ? pin.value : 0, transform: [{ rotate: `${side === 0 ? reels.left.value : reels.right.value}deg` }] }));
  return (
    <>
      <Animated.View style={[box(110), pack]}><Art name="pack" style={StyleSheet.absoluteFill} /></Animated.View>
      <Art name="hub" style={box(36)} />
      <Animated.View style={[box(36), turn]}><Art name="teeth" style={StyleSheet.absoluteFill} /></Animated.View>
      {pin ? <Animated.View style={[box(18), held]}><Art name="spindle" style={StyleSheet.absoluteFill} /></Animated.View> : null}
    </>
  );
});

/** Long titles are written smaller, as anyone would. Signs that sit on a letter take no room of their own. */
const hand = (line: string) => Math.min(18, (18 * 27) / Math.max(1, line.replace(/\p{M}/gu, "").length * (/[^\x00-\u0900]/.test(line) ? 1.2 : 1)));
/** The handwriting knows Latin and Devanagari letters. The other scripts are written in the letters of the app. */
const pen = (line: string) => (/[\u0980-\u0D7F]/.test(line) ? FONT[600] : FONT.hand);

type Props = { width: number; label: Label; side?: Side; reels?: Reels; pin?: SharedValue<number>; lying?: boolean; style?: StyleProp<ViewStyle> };
export const Tape = memo(function Tape({ width, label, side = "A", reels, pin, lying, style }: Props) {
  const own = useReels(0), k = width / 344, height = width * RATIO;
  useWords();
  const lines = label.lines.map(tr) as [string, string];
  // Indian letters carry signs above them, so they are written a little lower and smaller.
  const low = lines.map((line) => (/[\u0900-\u0D7F]/.test(line) ? { y: 2.5, size: Math.min(16.5, hand(line)) } : { y: 0, size: hand(line) }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={tr(`Tape: ${lines.join(" ").trim()}, side ${side}`)} style={[{ width, height }, style]}>
      {/* A little smaller than the shell, so that no gap shows between the tape and its shadow. */}
      {lying ? <View style={{ position: "absolute", left: 4 * k, right: 4 * k, top: 8 * k, bottom: 4 * k, borderRadius: 14 * k, backgroundColor: "#08070B", boxShadow: "0 5px 5px rgba(74,16,43,0.42), 0 18px 26px rgba(122,31,72,0.38)" }} /> : null}
      <Art name={side} style={{ position: "absolute", width, height }} />
      <Svg width={width} height={height} viewBox="-1 0 344 220" style={StyleSheet.absoluteFill}>
        <SvgText x={77} y={32} fontSize={9.5} fontFamily={FONT[600]} fill="#4E495C">{tr(label.show)}</SvgText>
        <SvgText x={307} y={32} fontSize={9.5} fontFamily={FONT[600]} fill="#4E495C" textAnchor="end">{tr(label.date)}</SvgText>
        <G transform="rotate(-0.8 77 50)"><SvgText x={77} y={50.5 + low[0]!.y} fontSize={low[0]!.size} fontFamily={pen(lines[0])} fill="#2438B8">{lines[0]}</SvgText></G>
        <G transform="rotate(-0.5 78 72)"><SvgText x={78} y={72 + low[1]!.y} fontSize={low[1]!.size} fontFamily={pen(lines[1])} fill="#2438B8">{lines[1]}</SvgText></G>
      </Svg>
      <View style={{ position: "absolute", left: WIN.x * k, top: WIN.y * k, width: WIN.w * k, height: WIN.h * k, borderRadius: 8 * k, overflow: "hidden" }}>
        <Reel side={0} k={k} reels={reels ?? own} pin={pin} />
        <Reel side={1} k={k} reels={reels ?? own} pin={pin} />
        <Art name="window" style={StyleSheet.absoluteFill} />
      </View>
    </View>
  );
});
