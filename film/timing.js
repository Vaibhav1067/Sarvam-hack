/** When every voice is heard, in film seconds. Used by the pictures and by the sound. */
export const VOICES = [
  { key: "flood", file: "asha-pickle-hi", at: 0.02, tempo: 1.12 },
  { key: "lens", file: "asha-pickle-ta", at: 7.0, tempo: 1.06 },
  { key: "salt", file: "kavin-salt-ta", at: 17.0, tempo: 1 },
  { key: "hers", file: "asha-pickle-hi", at: 22.1, tempo: 1.1, from: 0, to: 2.14 },
  { key: "yours", file: "asha-pickle-ta", at: 24.05, tempo: 1.06, from: 0, to: 2.02 },
  { key: "khana", file: "asha-khana-hi", at: 37.75, tempo: 1 },
];
/** When each word of the opening is spoken, measured in the finished recording and divided by its tempo. */
export const FLOOD = [
  ["आज", 0.1, 0], ["मैंने", 0.4, 0], ["आम का", 0.7, 0],
  ["अचार", 1.0, 1], ["डाला है।", 1.36, 1],
  ["बिल्कुल", 2.24, 2], ["वैसा,", 2.7, 2], ["जैसा", 3.03, 2],
  ["तुम्हारे", 3.32, 3], ["दादाजी को", 3.62, 3],
  ["पसंद", 4.1, 4], ["था।", 4.48, 4],
];
/** The phone rings: two short rings, then a rest. */
export const RINGS = [35.0, 36.2];
export const PICK_UP = 37.2;
