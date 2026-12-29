/** The floating bar. A drop of glass runs to the tab you press and stretches on the way. */
import { router, usePathname, type Href } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { feel } from "../lib/feel";
import { Glass, LOOK } from "./glass";
import { Icon, type IconName } from "./icons";
import { Press, T, way } from "./kit";
import { C, useScreen } from "./theme";
import { tr } from "../lib/words";

const TABS: { name: string; href: Href; icon: IconName; at: number }[] = [
  { name: "Home", href: "/home", icon: "home", at: 0 }, { name: "Shows", href: "/shows", icon: "shows", at: 1 },
  { name: "Question", href: "/question", icon: "question", at: 3 }, { name: "Family", href: "/family", icon: "family", at: 4 },
];
export const BAR = 68;
const PAD = 7;

function Tab({ tab, on, cell, onPress }: { tab: (typeof TABS)[number]; on: boolean; cell: number; onPress: () => void }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = withSpring(on ? 1 : 0, { stiffness: 300, damping: 18 }); }, [k, on]);
  const lift = useAnimatedStyle(() => ({ transform: [{ scale: 1 + k.value * 0.07 }] }));
  const color = on ? C.deep : C.grey;
  return (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: on }} aria-selected={on} accessibilityLabel={tr(tab.name)} onPress={onPress} style={{ position: "absolute", left: PAD + tab.at * cell, width: cell, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" }}>
      <Animated.View style={[{ alignItems: "center", gap: 2 }, lift]}><Icon name={tab.icon} size={24} color={color} /><T s={11.5} w={on ? 600 : 500} c={color} numberOfLines={1} style={{ lineHeight: 15 }}>{tab.name}</T></Animated.View>
    </Pressable>
  );
}

function Lens({ left, right }: { left: SharedValue<number>; right: SharedValue<number> }) {
  // The faster edge pulls away from the slower one. While it is long it is also a little thinner, as a drop would be.
  const style = useAnimatedStyle(() => {
    const wide = right.value - left.value, rest = 66, thin = Math.min(7, Math.max(0, wide - rest) * 0.09);
    return { left: left.value, width: wide, top: PAD + thin, bottom: PAD + thin };
  });
  const r = (BAR - PAD * 2) / 2;
  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", borderRadius: r, overflow: "hidden", backgroundColor: LOOK === "solid" ? "#FFE6EE" : "rgba(240,67,127,0.13)" }, style]}>
      {LOOK === "solid" ? null : (
        <>
          <LinearGradient colors={["rgba(255,255,255,0.95)", "rgba(255,255,255,0.12)", "rgba(255,205,222,0.5)"]} locations={[0, 0.55, 1]} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { borderRadius: r, boxShadow: "inset 0 1.5px 1px #FFFFFF, inset 0 -1.5px 2px rgba(240,67,127,0.38), inset 1.5px 0 2px rgba(255,255,255,0.9), inset -1.5px 0 2px rgba(255,170,200,0.7)" }]} />
        </>
      )}
    </Animated.View>
  );
}

export function Bar() {
  const { w, bottom } = useScreen(), path = usePathname(), wide = w - 28, cell = (wide - PAD * 2) / 5;
  const now = TABS.find((tab) => path.startsWith(String(tab.href))) ?? TABS[0]!;
  const left = useSharedValue(PAD + now.at * cell), right = useSharedValue(PAD + (now.at + 1) * cell);
  useEffect(() => {
    const to = PAD + now.at * cell, forward = to > left.value;
    const fast = { stiffness: 330, damping: 27, mass: 0.8 }, slow = { stiffness: 190, damping: 22, mass: 1 };
    left.value = withSpring(to, forward ? slow : fast);
    right.value = withSpring(to + cell, forward ? fast : slow);
  }, [cell, left, now.at, right]);
  const come = useSharedValue(1);
  useEffect(() => { come.value = withSpring(0, { stiffness: 170, damping: 20 }); }, [come]);
  const rise = useAnimatedStyle(() => ({ transform: [{ translateY: come.value * 130 }] }));
  const glow = useSharedValue(0);
  const ring = useAnimatedStyle(() => ({ opacity: glow.value * 0.5, transform: [{ scale: 1 + (1 - glow.value) * 0.5 }] }));
  return (
    <Animated.View accessibilityRole="tablist" style={[{ position: "absolute", bottom: Math.max(12, bottom - 6), width: wide, height: BAR, alignSelf: "center" }, rise]}>
      <Glass thick radius={BAR / 2} style={{ flex: 1 }}>
        <Lens left={left} right={right} />
        {TABS.map((tab) => (
          <Tab key={tab.name} tab={tab} on={tab === now} cell={cell} onPress={() => {
            if (tab === now) return;
            feel.tap();
            way.x = tab.at > now.at ? 1 : -1;
            router.navigate(tab.href);
          }} />
        ))}
      </Glass>
      <View pointerEvents="box-none" style={{ position: "absolute", left: PAD + 2 * cell, width: cell, top: -20, alignItems: "center" }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", top: 0, width: 56, height: 56, borderRadius: 28, backgroundColor: C.pink }, ring]} />
        <Press radius={28} accessibilityLabel="Record a voice note" onPress={() => { glow.value = 1; glow.value = withTiming(0, { duration: 420 }); router.push("/record"); }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, overflow: "hidden", boxShadow: "0 7px 16px rgba(212,30,96,0.42)" }}>
            <LinearGradient colors={["#FF7FA9", "#F0437F", "#DB2C6B"]} locations={[0, 0.5, 1]} style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><Icon name="mic" size={26} color="#FFFFFF" /></LinearGradient>
            <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 28, boxShadow: "inset 0 2px 2px rgba(255,255,255,0.75), inset 0 -3px 5px rgba(130,10,55,0.45), inset 0 0 0 2.5px rgba(255,255,255,0.55)" }]} />
          </View>
        </Press>
        <T s={11.5} w={500} c={C.grey} style={{ marginTop: 3.5, lineHeight: 15 }}>Record</T>
      </View>
    </Animated.View>
  );
}
