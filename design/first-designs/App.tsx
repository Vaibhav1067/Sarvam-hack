import { StatusBar } from "expo-status-bar";
import { Platform } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Gallery } from "./src/gallery/Gallery";
import { Picker } from "./src/gallery/Picker";

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      {Platform.OS === "web" ? <Gallery /> : <Picker />}
    </SafeAreaProvider>
  );
}
