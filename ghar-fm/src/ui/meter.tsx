/** A needle that follows how loud you really are. */
import { View } from "react-native";
import Animated, { useAnimatedStyle, type SharedValue } from "react-native-reanimated";
import Svg, { Path, Rect } from "react-native-svg";

export function Meter({ level }: { level: SharedValue<number> }) {
  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${-50 + level.value * 95}deg` }] }));
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="How loud you are" style={{ width: 150, height: 92, borderRadius: 12, overflow: "hidden" }}>
      <Svg width={150} height={92} viewBox="0 0 150 92">
        <Rect width={150} height={92} rx={12} fill="#3B0F22" /><Rect x={5} y={5} width={140} height={82} rx={8} fill="#FFF1D6" />
        <Path d="M25 52a62 62 0 0 1 74-19" fill="none" stroke="#1A1626" strokeWidth={2} /><Path d="M99 33a62 62 0 0 1 27 19" fill="none" stroke="#D3123F" strokeWidth={5} />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => <Path key={k} d="M75 24v7" stroke="#1A1626" strokeWidth={1.5} transform={`rotate(${-48 + k * 16} 75 90)`} />)}
      </Svg>
      {/* Turns around the foot of the needle, which is hidden behind the lower edge. */}
      <Animated.View style={[{ position: "absolute", left: 74, top: 31, width: 2, height: 118, alignItems: "center" }, swing]}><View style={{ width: 2, height: 59, borderRadius: 1, backgroundColor: "#D3123F" }} /></Animated.View>
      <View style={{ position: "absolute", left: 5, right: 5, bottom: 0, height: 18, backgroundColor: "#3B0F22" }} />
    </View>
  );
}
