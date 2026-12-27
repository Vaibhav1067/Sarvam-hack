/** The show as a wave. Each voice has its own colour. A finger can go to any moment. */
import { memo, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from "react-native-reanimated";
import Svg, { Rect } from "react-native-svg";
import { clock, pieceAt, TINT, type Piece } from "../lib/family";
import { tr } from "../lib/words";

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

export function Wave({ pieces, total, pos, onSeek }: { pieces: Piece[]; total: number; pos: number; onSeek?: (at: number) => void }) {
  const [wide, setWide] = useState(0);
  const k = useDerivedValue(() => withTiming(total ? pos / total : 0, { duration: 110 }));
  const cut = useAnimatedStyle(() => ({ width: Math.max(0, Math.min(1, k.value)) * wide }));
  const to = (x: number) => wide && onSeek?.(Math.max(0, Math.min(0.995, x / wide)) * total);
  return (
    <View
      onLayout={(event) => setWide(event.nativeEvent.layout.width)} style={{ height: 40, flex: 1, justifyContent: "center", cursor: onSeek ? "pointer" : undefined }}
      accessible accessibilityRole={onSeek ? "adjustable" : "image"} accessibilityLabel={tr("Place in the show")} accessibilityValue={{ text: `${clock(pos)} of ${clock(total)}` }}
      accessibilityActions={onSeek ? [{ name: "increment" }, { name: "decrement" }] : undefined}
      onAccessibilityAction={({ nativeEvent }) => onSeek?.(Math.max(0, Math.min(total - 0.1, pos + (nativeEvent.actionName === "increment" ? 5 : -5))))}
      onStartShouldSetResponder={() => !!onSeek} onMoveShouldSetResponder={() => !!onSeek} onResponderRelease={({ nativeEvent }) => to(nativeEvent.locationX)}
    >
      <View pointerEvents="none" style={{ height: 36 }}><Bars pieces={pieces} total={total} dim /></View>
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, top: 2, height: 36, overflow: "hidden" }, cut]}><View style={{ width: wide, height: 36 }}><Bars pieces={pieces} total={total} /></View></Animated.View>
    </View>
  );
}
