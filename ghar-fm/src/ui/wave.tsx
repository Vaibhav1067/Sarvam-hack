/** The show as a wave. Each voice has its own colour. A finger can go to any moment. */
import { memo, useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Rect } from "react-native-svg";
import { clock, pieceAt, TINT, type Piece } from "../lib/family";
import { tr } from "../lib/words";
import { C } from "./theme";

const BARS = 58;
const Bars = memo(function Bars({ pieces, total, dim }: { pieces: Piece[]; total: number; dim?: boolean }) {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${BARS * 4} 36`} preserveAspectRatio="none" opacity={dim ? 0.32 : 1}>
      {Array.from({ length: BARS }, (_, i) => {
        const who = pieces[pieceAt(pieces, (i / BARS) * total)]?.who, v = who ? 7 + 26 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.63 + 1)) : 5;
        return <Rect key={i} x={i * 4} y={18 - v / 2} width={2.5} height={v} rx={1.2} fill={who ? TINT[who.face] : "#8B8599"} />;
      })}
    </Svg>
  );
});

/** On a computer it can be reached with Tab, and the arrow keys move it five seconds, as on any slider. Home goes to the start. */
const keys = (move: (by: number | null) => void, pos: number, total: number) => (Platform.OS !== "web" ? null : {
  tabIndex: 0 as const, "aria-valuemin": 0, "aria-valuemax": Math.round(total), "aria-valuenow": Math.round(pos), "aria-valuetext": `${clock(pos)} / ${clock(total)}`,
  onKeyDown: (event: { key: string; preventDefault: () => void; stopPropagation: () => void }) => {
    const by = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5, Home: null }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    move(by);
  },
});

export function Wave({ pieces, total, pos, onSeek }: { pieces: Piece[]; total: number; pos: number; onSeek?: (at: number) => void }) {
  const [wide, setWide] = useState(0);
  const k = useDerivedValue(() => withTiming(total ? pos / total : 0, { duration: 110 }));
  // While a finger slides over it the wave goes along, and it waits there until the tape has wound to that place.
  const held = useSharedValue(-1), grown = useSharedValue(0), late = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(late.current), []);
  const shown = useDerivedValue(() => Math.max(0, Math.min(1, held.value >= 0 ? held.value : k.value)));
  const cut = useAnimatedStyle(() => ({ width: shown.value * wide }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: shown.value * wide - 7 }, { scale: 1 + grown.value * 0.5 }] }));
  const slide = (x: number) => { clearTimeout(late.current); if (wide) held.value = Math.max(0, Math.min(1, x / wide)); };
  const drop = () => { grown.value = withTiming(0, { duration: 180 }); late.current = setTimeout(() => { held.value = -1; }, 650); };
  const to = (x: number) => wide && onSeek?.(Math.max(0, Math.min(0.995, x / wide)) * total);
  return (
    <View
      onLayout={(event) => setWide(event.nativeEvent.layout.width)} style={{ height: 44, flex: 1, justifyContent: "center", cursor: onSeek ? "pointer" : undefined }}
      {...((onSeek ? keys((by) => onSeek(Math.max(0, Math.min(total - 0.1, by === null ? 0 : pos + by))), pos, total) : null) as object)}
      accessible accessibilityRole={onSeek ? "adjustable" : "image"} accessibilityLabel={tr("Place in the show")} accessibilityValue={{ text: `${clock(pos)} of ${clock(total)}` }}
      accessibilityActions={onSeek ? [{ name: "increment" }, { name: "decrement" }] : undefined}
      onAccessibilityAction={({ nativeEvent }) => onSeek?.(Math.max(0, Math.min(total - 0.1, pos + (nativeEvent.actionName === "increment" ? 5 : -5))))}
      onStartShouldSetResponder={() => !!onSeek} onMoveShouldSetResponder={() => !!onSeek} onResponderTerminate={drop}
      onResponderGrant={({ nativeEvent }) => { grown.value = withTiming(1, { duration: 120 }); slide(nativeEvent.locationX); }} onResponderMove={({ nativeEvent }) => slide(nativeEvent.locationX)}
      onResponderRelease={({ nativeEvent }) => { slide(nativeEvent.locationX); drop(); to(nativeEvent.locationX); }}
    >
      <View pointerEvents="none" style={{ height: 36 }}><Bars pieces={pieces} total={total} dim /></View>
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 4, height: 36, overflow: "hidden" }, cut]}><View style={{ width: wide, height: 36 }}><Bars pieces={pieces} total={total} /></View></Animated.View>
      {onSeek ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 15, width: 14, height: 14, borderRadius: 7, backgroundColor: C.ink, borderWidth: 2, borderColor: "#FFFFFF", boxShadow: "0 1px 4px rgba(74,16,43,0.4)" }, knob]} /> : null}
    </View>
  );
}
