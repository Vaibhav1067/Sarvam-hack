/**
 * One whole font is 2 MB, because it holds the letters of ten scripts. On the web each script is a small file of its own, made by
 * scripts/make-fonts.py, and the browser fetches only the ones it meets on the page. So nothing has to wait for them.
 */
const JOIN = "U+0951-0952,U+0964-0965,U+200C-200D,U+25CC";
const SCRIPTS: Record<string, string> = {
  latin: "U+0000-024F,U+02BB-02DC,U+1E00-1EFF,U+2000-200B,U+200E-206F,U+20A0-20CF,U+2100-2199,U+2212,U+2215,U+2248,U+2260-2265",
  beng: `U+0980-09FF,${JOIN}`, guru: `U+0A00-0A7F,U+A830-A839,${JOIN}`, gujr: `U+0A80-0AFF,${JOIN}`, orya: `U+0B00-0B7F,${JOIN}`, taml: `U+0B80-0BFF,${JOIN}`,
  telu: `U+0C00-0C7F,${JOIN}`, knda: `U+0C80-0CFF,${JOIN}`, mlym: `U+0D00-0D7F,${JOIN}`, deva: `U+0900-097F,U+1CD0-1CFF,U+A8E0-A8FF,${JOIN}`,
};
const SANS = ["GoogleSans_400Regular", "GoogleSans_500Medium", "GoogleSans_600SemiBold", "GoogleSans_700Bold"], HAND = "Kalam_700Bold";
const face = (font: string, script: string) =>
  `@font-face{font-family:"${font}";src:url(/fonts/${font}-${script}.woff2) format("woff2");font-display:swap;unicode-range:${SCRIPTS[script]}}`;

/** For the head of the page. */
export const FACES = [...SANS.flatMap((font) => Object.keys(SCRIPTS).map((script) => face(font, script))), face(HAND, "latin"), face(HAND, "deva")].join("");
/** Every page needs these, so the browser is told at once. */
export const FIRST = [...SANS, HAND].map((font) => `/fonts/${font}-latin.woff2`);

export const useLetters = () => true;
