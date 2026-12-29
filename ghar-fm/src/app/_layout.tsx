import { Stack, usePathname } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useMemo } from "react";
import { AppState, Platform, useWindowDimensions, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { feel } from "../lib/feel";
import { refresh, useStore, wake } from "../lib/store";
import { FlightLayer } from "../tape/flight";
import { useArt } from "../tape/art";
import { skinOf } from "../tape/skins";
import { useLetters } from "../ui/fonts";
import { Ground } from "../ui/kit";
import { Rail } from "../ui/rail";
import { Frame, GUIDE, GUIDED, RAIL, WIDE } from "../ui/theme";
import { TourLayer } from "../tour/layer";
import { useTour } from "../tour/tour";

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const letters = useLetters();
  const awake = useStore((s) => s.ready), player = useStore((s) => skinOf(s.me.player).id);
  // The pictures of the tape and the player are loaded first, so that a moving tape never starts empty.
  const art = useArt(awake ? player : null), ready = awake && letters && art;
  // On a computer the menu stands at the side. Whoever only has a link sees one page, made for a hand, on any screen.
  const { width } = useWindowDimensions(), path = usePathname(), joined = useStore((s) => s.me.joined), narrow = path === "/bolo", touring = useTour((s) => !!s.on);
  const web = Platform.OS === "web" && ready && joined, guide = web && touring && width >= GUIDED, rail = guide ? GUIDE : web && width >= WIDE && !narrow ? RAIL : 0, frame = useMemo(() => ({ rail, narrow, guide }), [guide, narrow, rail]);
  useEffect(() => {
    void wake();
    feel.load();
    const watch = AppState.addEventListener("change", (to) => { if (to === "active") void refresh(); });
    return () => watch.remove();
  }, []);
  useEffect(() => {
    if (!ready) return;
    void SplashScreen.hideAsync().catch(() => {});
    if (Platform.OS === "web") document.getElementById("hello")?.remove();
  }, [ready]);
  return (
    <SafeAreaProvider>
      <Frame.Provider value={frame}><View style={{ flex: 1 }}>
        <Ground />
        <View style={{ flex: 1, flexDirection: "row" }}>{guide ? <View style={{ width: GUIDE }} /> : rail ? <Rail /> : null}<View style={{ flex: 1 }}>{ready ? (
          <Stack screenOptions={{ headerShown: false, animation: Platform.OS === "ios" ? "default" : "slide_from_right", contentStyle: { backgroundColor: Platform.OS === "web" ? "transparent" : "#FFD0E0" } }}>
            <Stack.Screen name="index" options={{ animation: "fade" }} />
            <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
            <Stack.Screen name="listen" options={{ animation: "fade", animationDuration: 220, gestureEnabled: false }} />
            <Stack.Screen name="call" options={{ animation: "slide_from_bottom" }} />
            <Stack.Screen name="record" options={{ animation: "slide_from_bottom" }} />
            <Stack.Screen name="sent" options={{ animation: "fade", gestureEnabled: false }} />
          </Stack>
        ) : null}</View></View>
        {ready ? <FlightLayer /> : null}
        {ready ? <TourLayer /> : null}
      </View></Frame.Provider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
