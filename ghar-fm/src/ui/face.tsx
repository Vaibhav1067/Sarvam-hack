/** The drawn faces of the family, with an optional green light for "free now". */
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import type { FaceId } from "../lib/family";
import { Press } from "./kit";
import { C } from "./theme";

type Look = { bg: string; skin: string; hair: string; top: string; long?: boolean; bun?: boolean; glasses?: boolean; bindi?: boolean; sari?: string; moustache?: boolean };
const LOOKS: Record<FaceId, Look> = {
  dadi: { bg: "#CFE8E3", skin: "#C98F65", hair: "#E9E6EA", top: "#8457B8", bun: true, glasses: true, bindi: true, sari: "#FFC94D" },
  meera: { bg: "#FFE08A", skin: "#B0754C", hair: "#2B1B1B", top: "#F0437F", long: true },
  rupa: { bg: "#FFD0B8", skin: "#BF8459", hair: "#241818", top: "#FFFFFF", long: true, bindi: true, sari: "#D2263B" },
  kavin: { bg: "#C5DBFA", skin: "#8A583A", hair: "#17110F", top: "#FF8A3C" },
  ravi: { bg: "#DCD3F2", skin: "#A56E48", hair: "#4A4248", top: "#2E7D78", moustache: true },
};

export function Face({ id, size = 48, free, ring = 2 }: { id: FaceId; size?: number; free?: boolean; ring?: number }) {
  const a = LOOKS[id], dot = Math.max(14, size * 0.2), beat = useSharedValue(0);
  useEffect(() => { beat.value = free ? withRepeat(withTiming(1, { duration: 1700, easing: Easing.out(Easing.quad) }), -1) : 0; }, [free, beat]);
  const pulse = useAnimatedStyle(() => ({ opacity: 0.55 * (1 - beat.value), transform: [{ scale: 1 + beat.value * 1.1 }] }));
  return (
    <View aria-hidden style={{ width: size, height: size }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", boxShadow: `0 0 0 ${ring}px #FFFFFF` }}>
        <Svg width={size} height={size} viewBox="0 0 60 60">
          <Rect width={60} height={60} fill={a.bg} />
          {a.bun ? <Circle cx={41} cy={11} r={7} fill={a.hair} /> : null}
          <Path d={a.long ? "M15 48V25a15 16 0 0 1 30 0v23z" : "M17 29v-6a13 14 0 0 1 26 0v6z"} fill={a.hair} />
          <Path d="M8 62c0-15 10-18 22-18s22 3 22 18z" fill={a.top} />
          {a.sari ? <Path d="M14 47l8-2 22 17H31z" fill={a.sari} /> : null}
          <Path d="M25 36h10v9a5 5 0 0 1-10 0z" fill={a.skin} />
          <Path d="M25 40q5 4 10 0v3q-5 4-10 0z" fill="#000" opacity={0.14} />
          <Ellipse cx={30} cy={28} rx={11} ry={13} fill={a.skin} />
          <Path d="M18.500 26c0-15 23-15 23 0-2-5-6-8-11.500-9-5.500 1-9.500 4-11.500 9z" fill={a.hair} />
          <Circle cx={25.5} cy={28} r={1.3} fill="#22161A" /><Circle cx={34.5} cy={28} r={1.3} fill="#22161A" />
          {a.moustache ? <Path d="M24 33q6-4 12 0-6 2-12 0z" fill={a.hair} /> : null}
          <Path d={a.moustache ? "M25.500 35q4.500 4 9 0" : "M25.500 34q4.500 4 9 0"} stroke="#5B2A20" strokeWidth={1.5} fill="none" strokeLinecap="round" />
          {a.glasses ? <G fill="none" stroke="#3A2F38" strokeWidth={1.2}><Circle cx={25.5} cy={28} r={4.2} /><Circle cx={34.5} cy={28} r={4.2} /><Path d="M29.700 27.500h.6" /></G> : null}
          {a.bindi ? <Circle cx={30} cy={21.500} r={1.2} fill="#C21E3A" /> : null}
        </Svg>
      </View>
      {free ? (
        <View style={{ position: "absolute", right: -1, bottom: -1, width: dot, height: dot }}>
          <Animated.View style={[{ position: "absolute", inset: 0, borderRadius: dot, backgroundColor: "#1DB56A" }, pulse]} />
          <View style={{ flex: 1, borderRadius: dot, backgroundColor: "#1DB56A", borderWidth: Math.max(2.5, dot * 0.17), borderColor: "#FFFFFF" }} />
        </View>
      ) : null}
    </View>
  );
}

const NAMES: Record<FaceId, string> = { meera: "Long dark hair", kavin: "Short dark hair", rupa: "Tied hair and a sari", ravi: "Grey hair and a moustache", dadi: "White bun and glasses" };
/** Pick the face your family sees. */
export function Faces({ on, onPick }: { on: FaceId; onPick: (id: FaceId) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row", justifyContent: "space-between" }}>
      {(Object.keys(NAMES) as FaceId[]).map((id) => (
        <Press key={id} accessibilityRole="radio" accessibilityState={{ checked: id === on }} aria-checked={id === on} accessibilityLabel={NAMES[id]} onPress={() => onPick(id)}>
          <View style={{ padding: 3, borderRadius: 40, borderWidth: 3, borderColor: id === on ? C.pink : "transparent" }}><Face id={id} size={50} /></View>
        </Press>
      ))}
    </View>
  );
}
