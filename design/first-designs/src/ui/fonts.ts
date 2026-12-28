/** Every font file in use. Each design loads only its own. */
import { AnekBangla_700Bold } from "@expo-google-fonts/anek-bangla/700Bold";
import { AnekDevanagari_700Bold } from "@expo-google-fonts/anek-devanagari/700Bold";
import { AnekLatin_600SemiBold } from "@expo-google-fonts/anek-latin/600SemiBold";
import { AnekLatin_800ExtraBold } from "@expo-google-fonts/anek-latin/800ExtraBold";
import { AnekTamil_700Bold } from "@expo-google-fonts/anek-tamil/700Bold";
import { AnekTelugu_700Bold } from "@expo-google-fonts/anek-telugu/700Bold";
import { Baloo2_500Medium } from "@expo-google-fonts/baloo-2/500Medium";
import { Baloo2_700Bold } from "@expo-google-fonts/baloo-2/700Bold";
import { Baloo2_800ExtraBold } from "@expo-google-fonts/baloo-2/800ExtraBold";
import { BalooDa2_500Medium } from "@expo-google-fonts/baloo-da-2/500Medium";
import { BalooDa2_700Bold } from "@expo-google-fonts/baloo-da-2/700Bold";
import { BalooThambi2_500Medium } from "@expo-google-fonts/baloo-thambi-2/500Medium";
import { BalooThambi2_700Bold } from "@expo-google-fonts/baloo-thambi-2/700Bold";
import { Catamaran_500Medium } from "@expo-google-fonts/catamaran/500Medium";
import { Catamaran_700Bold } from "@expo-google-fonts/catamaran/700Bold";
import { Hind_500Medium } from "@expo-google-fonts/hind/500Medium";
import { Hind_700Bold } from "@expo-google-fonts/hind/700Bold";
import { HindSiliguri_500Medium } from "@expo-google-fonts/hind-siliguri/500Medium";
import { HindSiliguri_700Bold } from "@expo-google-fonts/hind-siliguri/700Bold";
import { Jost_500Medium } from "@expo-google-fonts/jost/500Medium";
import { Jost_700Bold } from "@expo-google-fonts/jost/700Bold";
import { Kalam_700Bold } from "@expo-google-fonts/kalam/700Bold";
import { Kanit_500Medium } from "@expo-google-fonts/kanit/500Medium";
import { Kanit_800ExtraBold_Italic } from "@expo-google-fonts/kanit/800ExtraBold_Italic";
import { Kavivanar_400Regular } from "@expo-google-fonts/kavivanar/400Regular";
import { Khand_600SemiBold } from "@expo-google-fonts/khand/600SemiBold";
import { Khand_700Bold } from "@expo-google-fonts/khand/700Bold";
import { Mukta_400Regular } from "@expo-google-fonts/mukta/400Regular";
import { Mukta_600SemiBold } from "@expo-google-fonts/mukta/600SemiBold";
import { MuktaMalar_600SemiBold } from "@expo-google-fonts/mukta-malar/600SemiBold";

const telugu = { AnekTelugu_700Bold };

export const FONTS = {
  gallery: { AnekLatin_600SemiBold, AnekLatin_800ExtraBold, Mukta_400Regular, Mukta_600SemiBold },
  transistor: {
    ...telugu, Jost_500Medium, Jost_700Bold, Hind_500Medium, Hind_700Bold, Catamaran_500Medium, Catamaran_700Bold,
    HindSiliguri_500Medium, HindSiliguri_700Bold,
  },
  booth: {
    ...telugu, Khand_600SemiBold, Khand_700Bold, Mukta_600SemiBold, MuktaMalar_600SemiBold, HindSiliguri_700Bold,
  },
  cassette: {
    ...telugu, Kanit_500Medium, Kanit_800ExtraBold_Italic, Kalam_700Bold, Kavivanar_400Regular, HindSiliguri_500Medium,
  },
  khidki: {
    ...telugu, Baloo2_500Medium, Baloo2_700Bold, Baloo2_800ExtraBold, BalooDa2_500Medium, BalooDa2_700Bold,
    BalooThambi2_500Medium, BalooThambi2_700Bold,
  },
  overlap: {
    ...telugu, AnekLatin_600SemiBold, AnekLatin_800ExtraBold, AnekDevanagari_700Bold, AnekTamil_700Bold,
    AnekBangla_700Bold, Mukta_400Regular, Mukta_600SemiBold,
  },
};
