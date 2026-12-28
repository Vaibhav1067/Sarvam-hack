import { GoogleSans_400Regular } from "@expo-google-fonts/google-sans/400Regular";
import { GoogleSans_500Medium } from "@expo-google-fonts/google-sans/500Medium";
import { GoogleSans_600SemiBold } from "@expo-google-fonts/google-sans/600SemiBold";
import { GoogleSans_700Bold } from "@expo-google-fonts/google-sans/700Bold";
import { Kalam_700Bold } from "@expo-google-fonts/kalam/700Bold";
import { useFonts } from "expo-font";

/** True when text can be drawn. A phone has the whole fonts inside the app. The web has its own way, in fonts.web.ts. */
export function useLetters(): boolean {
  const [loaded, error] = useFonts({ GoogleSans_400Regular, GoogleSans_500Medium, GoogleSans_600SemiBold, GoogleSans_700Bold, Kalam_700Bold });
  return loaded || !!error;
}
