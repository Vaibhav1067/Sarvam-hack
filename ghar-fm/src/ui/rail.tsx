/** The menu at the side of a computer screen. It stays while the pages change. */
import { router, usePathname, type Href } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { useStore } from "../lib/store";
import { tr } from "../lib/words";
import { useReels, useRun } from "../tape/reels";
import { Tape } from "../tape/tape";
import { Runner } from "../tour/runner";
import { Spot } from "../tour/spot";
import { openTour, useTour } from "../tour/tour";
import { Face } from "./face";
import { Icon, type IconName } from "./icons";
import { Press, T, useNow, way } from "./kit";
import { C, RAIL } from "./theme";

const TABS: { name: string; href: Href; icon: IconName }[] = [
  { name: "Home", href: "/home", icon: "home" }, { name: "Shows", href: "/shows", icon: "shows" }, { name: "Question", href: "/question", icon: "question" }, { name: "Family", href: "/family", icon: "family" },
];
const HIGH = 50, GAP = 4;

/** Leaves whatever lies over the tabs first, so that going back never leads to an old page. */
export function goTab(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(href);
}

export function Rail() {
  const path = usePathname(), me = useStore((s) => s.me), free = useStore((s) => s.free), now = useNow(), touring = useTour((t) => t.on), reels = useReels(0.2);
  useRun(reels);
  const at = TABS.findIndex((tab) => path.startsWith(String(tab.href))), y = useSharedValue(Math.max(0, at) * (HIGH + GAP)), on = useSharedValue(at < 0 ? 0 : 1);
  useEffect(() => { on.value = withSpring(at < 0 ? 0 : 1, { stiffness: 260, damping: 26 }); if (at >= 0) y.value = withSpring(at * (HIGH + GAP), { stiffness: 300, damping: 26 }); }, [at, on, y]);
  const lens = useAnimatedStyle(() => ({ opacity: on.value, transform: [{ translateY: y.value }] }));
  return (
    <View style={{ width: RAIL, paddingHorizontal: 18, paddingTop: 26, paddingBottom: 20, backgroundColor: "#FFFFFF", boxShadow: "1px 0 0 rgba(138,31,74,0.10)", zIndex: 5 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Ghar FM" onPress={() => goTab("/home")} style={{ minHeight: 44, flexDirection: "row", alignItems: "center", gap: 11, paddingLeft: 6 }}>
        <Tape width={52} label={{ lines: ["", ""], show: "", date: "" }} reels={reels} />
        <T s={23} w={700}>Ghar FM</T>
      </Pressable>
      <Spot id="record"><Press radius={27} accessibilityLabel="Record a voice note" onPress={() => router.push("/record")} style={{ marginTop: 18 }}>
        <View style={{ height: 54, borderRadius: 27, overflow: "hidden", boxShadow: "0 6px 14px rgba(212,30,96,0.30)" }}>
          <LinearGradient colors={["#F0437F", "#D41E60"]} style={{ flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 }}><Icon name="mic" size={21} color="#FFFFFF" /><T s={16.5} w={600} c="#FFFFFF">Record a note</T></LinearGradient>
        </View>
      </Press></Spot>
      <View accessibilityRole="tablist" style={{ marginTop: 22, gap: GAP }}>
        <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, height: HIGH, borderRadius: 16, backgroundColor: "#FFE6EE" }, lens]} />
        {TABS.map((tab, i) => (
          <Pressable key={tab.name} accessibilityRole="tab" accessibilityLabel={tr(tab.name)} accessibilityState={{ selected: i === at }} aria-selected={i === at} onPress={() => { way.x = 0; if (i !== at) goTab(tab.href); }}
            style={({ hovered }: { hovered?: boolean }) => ({ height: HIGH, borderRadius: 16, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", gap: 13, backgroundColor: hovered && i !== at ? "rgba(26,22,38,0.045)" : "transparent" })}>
            <Icon name={tab.icon} size={22} color={i === at ? C.deep : C.grey} /><T s={16.5} w={i === at ? 600 : 500} c={i === at ? C.deep : C.ink}>{tab.name}</T>
          </Pressable>
        ))}
      </View>
      <View style={{ flex: 1 }} />
      {touring ? null : (
        <Press radius={20} accessibilityLabel="Show me around" onPress={() => openTour()} style={{ marginBottom: 14 }}>
          <View style={{ borderRadius: 20, backgroundColor: C.blush, paddingLeft: 12, paddingRight: 12, height: 72, flexDirection: "row", alignItems: "center", gap: 30 }}><Runner size={50} /><View style={{ flex: 1 }}><T s={15.5} w={600}>Show me around</T></View></View>
        </Press>
      )}
      <Press accessibilityLabel="Your profile" onPress={() => { if (path !== "/profile") router.push("/profile"); }}>
        <View style={[{ flexDirection: "row", alignItems: "center", gap: 11, paddingTop: 14, paddingLeft: 4, borderTopWidth: StyleSheet.hairlineWidth, borderColor: "rgba(26,22,38,0.16)" }]}>
          <Face id={me.face} size={42} free={free > now} /><View style={{ flex: 1 }}><T w={600} numberOfLines={1}>{me.name.trim() || "You"}</T><T s={13.5} c={C.grey} numberOfLines={1}>{me.demo ? "A sample family" : "Profile and settings"}</T></View>
        </View>
      </Press>
    </View>
  );
}
