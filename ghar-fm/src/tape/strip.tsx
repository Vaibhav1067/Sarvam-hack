/** What lights up and counts on a player: the lamp, the counter, and on some the dial or the title of the show. */
import { LinearGradient } from "expo-linear-gradient";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useDerivedValue, withTiming } from "react-native-reanimated";
import { T } from "../ui/kit";
import { fitting, FONT } from "../ui/theme";
import type { Skin } from "./skins";
import { tr } from "../lib/words";

/** One wheel of the counter. It rolls to its number. */
const Digit = memo(function Digit({ n, u }: { n: number; u: number }) {
  const high = 22 * u, roll = useDerivedValue(() => withTiming(n, { duration: 180 }));
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -roll.value * high }] }));
  return (
    <View style={{ width: 17 * u, height: high, borderRadius: 3 * u, overflow: "hidden", backgroundColor: "#1E1A26" }}>
      <Animated.View style={style}>{[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => <Animated.Text key={d} style={{ height: high, lineHeight: high, textAlign: "center", color: "#FFFFFF", fontFamily: FONT[600], fontSize: 14 * u }}>{d}</Animated.Text>)}</Animated.View>
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.75)", "rgba(255,255,255,0.14)", "rgba(0,0,0,0.75)"]} style={StyleSheet.absoluteFill} />
    </View>
  );
});

/** The radio dial. Its needle stands at the number of the show. */
const Dial = memo(function Dial({ no, u }: { no: number; u: number }) {
  const first = Math.floor((no - 1) / 14) * 14 + 1, at = useDerivedValue(() => withTiming(no - first, { duration: 700 }));
  const needle = useAnimatedStyle(() => ({ transform: [{ translateX: at.value * 21.7 * u }] }));
  return (
    <>
      <T s={13 * u} w={700} c="#4A1C06" style={{ position: "absolute", right: 27 * u, top: 241 * u, lineHeight: 18 * u }}>Show {no}</T>
      {Array.from({ length: 14 }, (_, i) => <T key={i} s={11.5 * u} w={700} c="#4A1C06" style={{ position: "absolute", left: (34 + i * 21.7 - 12) * u, width: 24 * u, top: 271.5 * u, lineHeight: 15 * u, textAlign: "center", letterSpacing: 0 }}>{first + i}</T>)}
      <Animated.View style={[{ position: "absolute", left: 32.3 * u, top: 257 * u, width: 3.4 * u, height: 16 * u, borderRadius: 2 * u, backgroundColor: "#D3122B" }, needle]} />
    </>
  );
});

type Props = { skin: Skin; on: boolean; count: number; no: number; title: string; u: number };
export const Strip = memo(function Strip({ skin, on, count, no, title, u }: Props) {
  const { lamp, count: counter } = skin, k = u * (lamp.s ?? 1), c = u * (counter?.s ?? 1), [glass, word, lip] = lamp.off;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {skin.id === "dial" ? <Dial no={no} u={u} /> : null}
      {skin.id === "long" ? <T s={14 * u} w={600} c="#4B4030" numberOfLines={1} style={{ position: "absolute", left: 20 * u, right: 20 * u, top: 264 * u, lineHeight: 20 * u, textAlign: "center" }}>{title}</T> : null}
      <View accessibilityLabel={tr(on ? "On air" : "Off air")} style={{ position: "absolute", left: lamp.x * u, top: lamp.y * u, width: (lamp.w ?? 58) * k, height: 24 * k, borderRadius: 7 * k, alignItems: "center", justifyContent: "center", backgroundColor: on ? "#FFF1D6" : glass, boxShadow: on ? "0 0 15px rgba(255,241,214,0.85), inset 0 0 5px #FFB347" : `inset 0 2px 3px rgba(0,0,0,0.5), 0 1px 0 ${lip ?? "rgba(255,255,255,0.35)"}` }}>
        <T s={fitting(tr("On air"), ((lamp.w ?? 58) - 16) * k, 13 * k)} w={700} c={on ? "#B80F2E" : word} numberOfLines={1} style={{ lineHeight: 17 * k }}>On air</T>
      </View>
      {counter ? (
        <View aria-hidden style={{ position: "absolute", left: counter.x * u, top: counter.y * u, flexDirection: "row", gap: 2, padding: 3 * c, borderRadius: 6 * c, backgroundColor: counter.back ?? "#17121A", boxShadow: `inset 0 2px 3px #000000, 0 1px 0 ${counter.lip ?? "rgba(255,255,255,0.4)"}` }}>
          {[...String(Math.floor(count) % 1000).padStart(3, "0")].map((d, i) => <Digit key={i} n={Number(d)} u={c} />)}
        </View>
      ) : null}
    </View>
  );
});
