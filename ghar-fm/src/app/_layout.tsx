import { GoogleSans_400Regular } from "@expo-google-fonts/google-sans/400Regular";
import { GoogleSans_500Medium } from "@expo-google-fonts/google-sans/500Medium";
import { GoogleSans_600SemiBold } from "@expo-google-fonts/google-sans/600SemiBold";
import { GoogleSans_700Bold } from "@expo-google-fonts/google-sans/700Bold";
import { Kalam_700Bold } from "@expo-google-fonts/kalam/700Bold";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import Head from "expo-router/head";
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
import { Ground } from "../ui/kit";

void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function Root() {
  const [fonts, fontError] = useFonts({ GoogleSans_400Regular, GoogleSans_500Medium, GoogleSans_600SemiBold, GoogleSans_700Bold, Kalam_700Bold });
  const awake = useStore((s) => s.ready), player = useStore((s) => skinOf(s.me.player).id);
  // The pictures of the tape and the player are loaded first, so that a moving tape never starts empty.
  const art = useArt(awake ? player : null), ready = awake && (fonts || !!fontError) && art;
  useEffect(() => {
    void wake();
    feel.load();
    const watch = AppState.addEventListener("change", (to) => { if (to === "active") void refresh(); });
    return () => watch.remove();
  }, []);
  useEffect(() => { if (ready) void SplashScreen.hideAsync().catch(() => {}); }, [ready]);
  return (
    <SafeAreaProvider>
      {Platform.OS === "web" ? (
        <Head>
          <title>Ghar FM</title>
          <meta name="description" content="Your family's own radio station. Everyone sends a short voice note, and you all get one show, each in your own language." />
          <meta name="theme-color" content="#FFD0E0" />
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        </Head>
      ) : null}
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
