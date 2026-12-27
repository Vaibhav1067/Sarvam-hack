/** Words turning into the locked letters we store, and a lock that snaps shut. */
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import Svg, { Path, Rect } from "react-native-svg";
import { FONT, C } from "./theme";
import { tr } from "../lib/words";

export function Lock({ shut, size = 74, color = C.deep }: { shut: boolean; size?: number; color?: string }) {
  const k = useSharedValue(shut ? 1 : 0), hop = useSharedValue(0);
  useEffect(() => {
    k.value = withSpring(shut ? 1 : 0, { stiffness: 330, damping: 15 });
    if (shut) { hop.value = 1; hop.value = withTiming(0, { duration: 380 }); }
  }, [hop, k, shut]);
  const bow = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - k.value) * -size * 0.13 }, { rotateZ: `${(1 - k.value) * 13}deg` }] }));
  const body = useAnimatedStyle(() => ({ transform: [{ scale: 1 + hop.value * 0.09 }] }));
  return (
    <Animated.View aria-hidden style={[{ width: size, height: size }, body]}>
      <Animated.View style={[{ position: "absolute", width: size, height: size, transformOrigin: "68% 45%" }, bow]}><Svg width={size} height={size} viewBox="0 0 48 48"><Path d="M15 24v-7a9 9 0 0 1 18 0v7" fill="none" stroke="#8E8799" strokeWidth={5} strokeLinecap="round" /><Path d="M15 23v-6a9 9 0 0 1 8-8.900" fill="none" stroke="#D9D5E2" strokeWidth={1.6} strokeLinecap="round" /></Svg></Animated.View>
      <Svg width={size} height={size} viewBox="0 0 48 48"><Rect x={8} y={21} width={32} height={23} rx={6} fill={color} /><Rect x={8} y={21} width={32} height={5} rx={2.5} fill="#FFFFFF" opacity={0.25} /><Rect x={22} y={29} width={4} height={8} rx={2} fill="#FFFFFF" /></Svg>
    </Animated.View>
  );
}

/** Goes letter by letter from what the family reads to what we hold, and back. */
export function Cipher({ plain, locked, shut, lines = 4 }: { plain: string; locked: string; shut: boolean; lines?: number }) {
  const [k, setK] = useState(shut ? 1 : 0), now = useRef(k);
  useEffect(() => {
    const from = now.current, to = shut ? 1 : 0, began = Date.now();
    if (from === to) return;
    const timer = setInterval(() => {
      const t = Math.min(1, (Date.now() - began) / 700);
      now.current = from + (to - from) * t;
      setK(now.current);
      if (t === 1) clearInterval(timer);
    }, 40);
    return () => clearInterval(timer);
  }, [shut]);
  const chars = [...plain], far = Math.round(k * (chars.length + 1));
  const text = far === 0 ? plain : locked.slice(0, far) + chars.slice(far).join("") + (k === 1 ? locked.slice(far, 150) : "");
  return (
    <View accessible accessibilityLabel={shut ? tr("Unreadable locked letters") : plain} style={{ height: lines * 26 }}>
      <Animated.Text numberOfLines={lines} style={{ fontFamily: FONT[500], fontSize: 18, lineHeight: 26, color: k > 0.5 ? "#8A3B5A" : C.ink }}>{text}</Animated.Text>
    </View>
  );
}
