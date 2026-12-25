/**
 * Anek for headings, Mukta for reading. Only the Latin files are preloaded.
 * The browser fetches another script's file when a page first shows that script.
 */
import {
  Anek_Bangla,
  Anek_Devanagari,
  Anek_Gujarati,
  Anek_Gurmukhi,
  Anek_Kannada,
  Anek_Latin,
  Anek_Malayalam,
  Anek_Odia,
  Anek_Tamil,
  Anek_Telugu,
  Mukta,
  Mukta_Malar,
} from "next/font/google";

const anekLatin = Anek_Latin({ subsets: ["latin"], axes: ["wdth"], variable: "--font-anek-latin" });
const anekDevanagari = Anek_Devanagari({ preload: false, axes: ["wdth"], variable: "--font-anek-devanagari" });
const anekTamil = Anek_Tamil({ preload: false, axes: ["wdth"], variable: "--font-anek-tamil" });
const anekTelugu = Anek_Telugu({ preload: false, axes: ["wdth"], variable: "--font-anek-telugu" });
const anekKannada = Anek_Kannada({ preload: false, axes: ["wdth"], variable: "--font-anek-kannada" });
const anekBangla = Anek_Bangla({ preload: false, axes: ["wdth"], variable: "--font-anek-bangla" });
const anekGujarati = Anek_Gujarati({ preload: false, axes: ["wdth"], variable: "--font-anek-gujarati" });
const anekGurmukhi = Anek_Gurmukhi({ preload: false, axes: ["wdth"], variable: "--font-anek-gurmukhi" });
const anekMalayalam = Anek_Malayalam({ preload: false, axes: ["wdth"], variable: "--font-anek-malayalam" });
const anekOdia = Anek_Odia({ preload: false, axes: ["wdth"], variable: "--font-anek-odia" });

const mukta = Mukta({ subsets: ["latin"], weight: ["400", "600", "700"], variable: "--font-mukta" });
const muktaMalar = Mukta_Malar({ preload: false, weight: ["400", "600", "700"], variable: "--font-mukta-malar" });

export const fontVariables = [
  anekLatin,
  anekDevanagari,
  anekTamil,
  anekTelugu,
  anekKannada,
  anekBangla,
  anekGujarati,
  anekGurmukhi,
  anekMalayalam,
  anekOdia,
  mukta,
  muktaMalar,
]
  .map((font) => font.variable)
  .join(" ");
