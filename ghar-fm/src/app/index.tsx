import { Redirect, router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from "react-native-reanimated";
import { startDemo, useStore } from "../lib/store";
import { useReels, useRun } from "../tape/reels";
import { Tape } from "../tape/tape";
import { Icon } from "../ui/icons";
import { Btn, Come, Page, Press, T } from "../ui/kit";
import { C, tapeOn, useScreen } from "../ui/theme";
import { tr, useWords } from "../lib/words";
import { LangRow } from "../ui/langrow";
import type { Cue } from "../tour/puppet";
import { Runner } from "../tour/runner";
import { startTour } from "../tour/tour";

const LABEL = { lines: ["Everyone at home,", "one show a week"] as [string, string], show: "Ghar FM, show 1", date: "Your family" };

const HELLO: Cue = { act: "hello", key: "welcome" };

export default function Welcome() {
  const joined = useStore((s) => s.me.joined), { u, h, wide, full } = useScreen(), reels = useReels(0.12);
  useRun(reels);
  // Some languages need more letters for the same words.
  useWords();
  const long = tr("Your family's own radio station").length > 32;
  const drop = useSharedValue(0), sway = useSharedValue(0);
  useEffect(() => {
    reels.speed.value = withDelay(700, withTiming(1, { duration: 900 }));
    drop.value = withDelay(80, withSpring(1, { stiffness: 120, damping: 21 }));
    sway.value = withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), -1, true);
  }, [drop, reels, sway]);
  const fall = useAnimatedStyle(() => ({ opacity: Math.min(1, drop.value * 2), transform: [{ translateY: (1 - drop.value) * -150 + sway.value * 5 }, { rotateZ: `${(1 - drop.value) * -9 - 1.5 + sway.value * 1.5}deg` }] }));
  if (joined) return <Redirect href="/home" />;
  const judge = (
    <Press accessibilityLabel="Tour for judges" onPress={() => { startDemo(); startTour("judges"); }}>
      <View style={{ minHeight: 76, borderRadius: 24, backgroundColor: C.deep, flexDirection: "row", alignItems: "center", gap: 34, paddingLeft: 16, paddingRight: 18, boxShadow: "0 8px 20px rgba(212,30,96,0.28)" }}>
        <Runner size={56} cue={HELLO} /><View style={{ flex: 1 }}><T s={17.5} w={700} c="#FFFFFF">Tour for judges</T><T s={14.5} c="#FFFFFF" style={{ lineHeight: 19 }}>Every Sarvam feature, live, in 5 minutes</T></View><Icon name="next" size={20} color="#FFFFFF" />
      </View>
    </Press>
  );
  if (wide) return (
    <Page span={1000}>
      <View style={{ minHeight: h - 104, flexDirection: "row", alignItems: "center", gap: 64 }}>
        <Come i={1} style={{ width: Math.min(500, full * 0.5) }}>
          <T s={long ? 40 : 54} w={700} style={{ lineHeight: long ? 48 : 58, letterSpacing: -1.2 }}>Your family's own radio station</T>
          <T s={19} c={C.grey} style={{ marginTop: 16, lineHeight: 28 }}>Everyone sends a short voice note. You all get one show, each in your own language, and a good reason to call home.</T>
          <View style={{ marginTop: 26, gap: 12 }}>
            {judge}
            <View style={{ flexDirection: "row", gap: 10 }}><Btn icon="play" label="Try the demo" style={{ flex: 1.5 }} onPress={startDemo} /><Btn tone="pink" label="Sign up" style={{ flex: 1 }} onPress={() => router.push("/join")} /><Btn tone="light" label="Sign in" style={{ flex: 1 }} onPress={() => router.push("/signin")} /></View>
          </View>
          <View style={{ marginTop: 24 }}><LangRow /></View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, marginTop: 18 }}><Icon name="lock" size={20} color={C.deep} /><T w={500} style={{ flex: 1 }}>Saved recordings are locked. Only your family holds the key.</T></View>
        </Come>
        <Animated.View style={[{ flex: 1, alignItems: "center" }, fall]}><Tape width={tapeOn(full)} label={LABEL} reels={reels} lying /></Animated.View>
      </View>
    </Page>
  );
  return (
    <Page foot={<>
      {judge}
      <Btn icon="play" label="Try the demo" onPress={startDemo} />
      <View style={{ flexDirection: "row", gap: 10 }}><Btn tone="pink" label="Sign up" style={{ flex: 1 }} onPress={() => router.push("/join")} /><Btn tone="light" label="Sign in" style={{ flex: 1 }} onPress={() => router.push("/signin")} /></View>
    </>}>
      <Animated.View style={[{ marginTop: Math.max(18, h * 0.045), alignItems: "center" }, fall]}><Tape width={340 * u * (h < 720 ? 0.72 : 1)} label={LABEL} reels={reels} lying /></Animated.View>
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
