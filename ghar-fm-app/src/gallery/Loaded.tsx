import { useFonts } from "expo-font";
import type { ReactNode } from "react";
import { View } from "react-native";
import { FONTS } from "../ui/fonts";

/** Waits for the fonts of one design. If they fail, the phone's own fonts are used. */
export function Loaded({ fonts, ground, children }: { fonts: keyof typeof FONTS; ground: string; children: ReactNode }) {
  const [ready, problem] = useFonts(FONTS[fonts]);
  return ready || problem ? children : <View style={{ flex: 1, backgroundColor: ground }} />;
}
