import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { AppState, Platform, View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { feel } from "../lib/feel";
import { refresh, useStore, wake } from "../lib/store";
import { FlightLayer } from "../tape/flight";
import { useArt } from "../tape/art";
import { skinOf } from "../tape/skins";
import { useLetters } from "../ui/fonts";
import { Ground } from "../ui/kit";

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const letters = useLetters();
  const awake = useStore((s) => s.ready), player = useStore((s) => skinOf(s.me.player).id);
  // The pictures of the tape and the player are loaded first, so that a moving tape never starts empty.
  const art = useArt(awake ? player : null), ready = awake && letters && art;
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
      <View style={{ flex: 1 }}>
        <Ground />
        {ready ? (
          <Stack screenOptions={{ headerShown: false, animation: Platform.OS === "ios" ? "default" : "slide_from_right", contentStyle: { backgroundColor: Platform.OS === "web" ? "transparent" : "#FFD0E0" } }}>
            <Stack.Screen name="index" options={{ animation: "fade" }} />
            <Stack.Screen name="(tabs)" options={{ animation: "fade" }} />
            <Stack.Screen name="listen" options={{ animation: "fade", animationDuration: 220, gestureEnabled: false }} />
            <Stack.Screen name="call" options={{ animation: "slide_from_bottom" }} />
            <Stack.Screen name="record" options={{ animation: "slide_from_bottom" }} />
            <Stack.Screen name="sent" options={{ animation: "fade", gestureEnabled: false }} />
          </Stack>
        ) : null}
        {ready ? <FlightLayer /> : null}
      </View>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
