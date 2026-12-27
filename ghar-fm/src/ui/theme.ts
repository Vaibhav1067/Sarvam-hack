import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export const C = {
  ink: "#1A1626", grey: "#5F5A6E", pink: "#F0437F", deep: "#D41E60", orange: "#FF9A3D", yellow: "#FFCF4A", teal: "#38B6A5",
  call: "#0E7A45", red: "#C81E3C", pen: "#2438B8", blush: "#FFE0EA", wine: "#3B0F22", line: "#E7E4EE", mist: "#F3F1F7", white: "#FFFFFF",
};
/** The same everywhere, so that a change of screen never flashes. */
export const GROUND = { colors: ["#FFD0E0", "#FFEDF3", "#FFF8FA", "#FFE7EF"] as const, locations: [0, 0.35, 0.62, 1] as const };
export const FONT = { 400: "GoogleSans_400Regular", 500: "GoogleSans_500Medium", 600: "GoogleSans_600SemiBold", 700: "GoogleSans_700Bold", hand: "Kalam_700Bold" } as const;
export const WIDEST = 440;

/** About how wide a text is at size 1. The letters of the south are broader, and signs above or below a letter take no room. */
export const widthOf = (text: string) => [...text.replace(/\p{Mn}/gu, "")].reduce((sum, letter) => sum + (/[\u0B80-\u0BFF\u0D00-\u0D7F]/.test(letter) ? 0.92 : /[\u0B00-\u0CFF]/.test(letter) ? 0.8 : /[\s.,]/.test(letter) ? 0.27 : 0.58), 0);
/** The size at which a text fits on one line of this width, but never larger than `most`. */
export const fitting = (text: string, width: number, most: number) => Math.min(most, width / Math.max(1, widthOf(text)));

/** The phone we are on, or the phone-shaped column on a computer. */
export function useScreen() {
  const { width, height } = useWindowDimensions(), safe = useSafeAreaInsets();
  const w = Math.min(width, WIDEST), framed = Platform.OS === "web" && width > WIDEST;
  const top = Math.max(safe.top, Platform.OS === "web" ? 16 : 12), bottom = Math.max(safe.bottom, 16);
  /** How large a 350 point wide player or tape is drawn. Shorter phones get a slightly smaller one. */
  const u = Math.min((w - 40) / 350, Math.max(0.82, (height - top - 330) / 372), 1.14);
  /** Where the player stands. A phone without a notch leaves the tape some air above it. */
  const deck = top + 44 + Math.max(8, Math.min(64 - top, height - top - 44 - 372 * u - 280));
  return { deck, w, h: height, left: framed ? (width - w) / 2 : 0, framed, top, bottom, u };
}
