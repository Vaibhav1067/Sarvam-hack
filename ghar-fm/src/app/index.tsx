import { Redirect, router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { startDemo, useStore } from "../lib/store";
import { useReels, useRun } from "../tape/reels";
import { Tape } from "../tape/tape";
import { Icon } from "../ui/icons";
import { Btn, Come, Page, T } from "../ui/kit";
import { C, useScreen } from "../ui/theme";
import { tr, useWords } from "../lib/words";
import { LangRow } from "../ui/langrow";

const LABEL = { lines: ["Everyone at home,", "one show a week"] as [string, string], show: "Ghar FM, show 1", date: "Your family" };

export default function Welcome() {
  const joined = useStore((s) => s.me.joined), { u, h } = useScreen(), reels = useReels(0.12);
  useRun(reels);
  // Some languages need more letters for the same words.
  useWords();
  const long = tr("Your family's own radio station").length > 32;
  const drop = useSharedValue(0), sway = useSharedValue(0);
  useEffect(() => {
    reels.speed.value = withDelay(700, withTiming(1, { duration: 900 }));
    drop.value = withDelay(80, withSpring(1, { stiffness: 120, damping: 14 }));
    sway.value = withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [drop, reels, sway]);
  const fall = useAnimatedStyle(() => ({ opacity: Math.min(1, drop.value * 2), transform: [{ translateY: (1 - drop.value) * -150 + sway.value * 5 }, { rotateZ: `${(1 - drop.value) * -9 - 1.5 + sway.value * 1.5}deg` }] }));
  if (joined) return <Redirect href="/home" />;
  return (
    <Page foot={<>
      <Btn icon="play" label="Try the demo" onPress={startDemo} />
      <View style={{ flexDirection: "row", gap: 10 }}><Btn tone="pink" label="Sign up" style={{ flex: 1 }} onPress={() => router.push("/join")} /><Btn tone="light" label="Sign in" style={{ flex: 1 }} onPress={() => router.push("/signin")} /></View>
    </>}>
      <Animated.View style={[{ marginTop: Math.max(18, h * 0.045), alignItems: "center" }, fall]}><Tape width={340 * u} label={LABEL} reels={reels} lying /></Animated.View>
      <Come i={2} style={{ marginTop: 34 }}>
        <T s={long ? 28 : 35} w={700} style={{ lineHeight: long ? 34 : 39 }}>Your family's own radio station</T>
        <T s={18} c={C.grey} style={{ marginTop: 10 }}>Everyone sends a short voice note. You all get one show, each in your own language, and a good reason to call home.</T>
      </Come>
      <Come i={3} style={{ marginTop: 20 }}><LangRow /></Come>
      <Come i={4} style={{ marginTop: 18 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Icon name="lock" size={20} color={C.deep} /><T w={500} style={{ flex: 1 }}>Saved recordings are locked. Only your family holds the key.</T></View>
      </Come>
    </Page>
  );
}
