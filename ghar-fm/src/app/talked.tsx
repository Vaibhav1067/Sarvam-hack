import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";
import type { FaceId } from "../lib/family";
import { useStore } from "../lib/store";
import { Face } from "../ui/face";
import { Btn, Come, Head, Page, T } from "../ui/kit";
import { C } from "../ui/theme";

export default function Talked() {
  const { name = "Dadi", face = "dadi" } = useLocalSearchParams<Record<string, string>>(), me = useStore((s) => s.me), near = useSharedValue(0);
  useEffect(() => { near.value = withDelay(260, withSpring(1, { stiffness: 120, damping: 11 })); }, [near]);
  const left = useAnimatedStyle(() => ({ transform: [{ translateX: -62 * (1 - near.value) }] })), right = useAnimatedStyle(() => ({ transform: [{ translateX: 62 * (1 - near.value) }] }));
  return (
    <Page scroll={false} head={<Head title="After the call" onBack={() => router.replace("/home")} />} foot={<><Btn label="Yes, we talked" onPress={() => router.replace({ pathname: "/bonus", params: { name } })} /><Btn tone="light" label="Not this time" onPress={() => router.replace("/home")} /></>}>
      <View style={{ flex: 1, justifyContent: "center", paddingBottom: 40 }}>
        <View style={{ flexDirection: "row", justifyContent: "center" }}><Animated.View style={left}><Face id={me.face} size={112} ring={4} /></Animated.View><Animated.View style={[{ marginLeft: -24 }, right]}><Face id={face as FaceId} size={112} ring={4} /></Animated.View></View>
        <Come i={2} style={{ marginTop: 24, alignItems: "center" }}><T s={28} w={700} style={{ textAlign: "center" }}>Did you and {name} talk?</T><T s={17} c={C.grey} style={{ textAlign: "center", marginTop: 8, maxWidth: 300 }}>If you did, the host tells the family on the next show.</T></Come>
      </View>
    </Page>
  );
}
