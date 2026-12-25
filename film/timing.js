/** Every scene and how long it lasts, in seconds. Everything else is counted from here. A beat is half a second. */
export const LENGTH = {
  flood: 4.75, quiet: 2, lens: 3.75, home: 3.5, room: 2.5, record: 2.5, making: 2.5, player: 23 / 6, languages: 3.5 + 1 / 6,
  letter: 2.7, wish: 2.3, crowd: 4, call: 3.2, khana: 2.8, end: 4,
};
export const AT = {};
export const SECONDS = +Object.entries(LENGTH).reduce((sum, [id, long]) => (AT[id] = +sum.toFixed(5), sum + long), 0).toFixed(3);
/** When every voice is heard, in film seconds. Used by the pictures and by the sound. */
export const VOICES = [
  { key: "flood", file: "asha-pickle-hi", at: 0.02, tempo: 1.12 },
  { key: "lens", file: "asha-pickle-ta", at: 7.0, tempo: 1.06 },
  { key: "salt", file: "kavin-salt-ta", at: 17.0, tempo: 1 },
  { key: "hers", file: "asha-pickle-hi", at: AT.player + 0.1, tempo: 1.1, from: 0, to: 2.14 },
  { key: "yours", file: "asha-pickle-ta", at: AT.player + 2.05, tempo: 1.06, from: 0, to: 2.02 },
  { key: "khana", file: "asha-khana-hi", at: AT.khana + 0.55, tempo: 1 },
];
/** When each word of the opening is spoken, measured in the finished recording and divided by its tempo. */
export const FLOOD = [
  ["आज", 0.1, 0], ["मैंने", 0.4, 0], ["आम का", 0.7, 0],
  ["अचार", 1.0, 1], ["डाला है।", 1.36, 1],
  ["बिल्कुल", 2.24, 2], ["वैसा,", 2.7, 2], ["जैसा", 3.03, 2],
  ["तुम्हारे", 3.32, 3], ["दादाजी को", 3.62, 3],
  ["पसंद", 4.1, 4], ["था।", 4.48, 4],
];
/** The phone rings twice, each time in two short bursts, and the second is cut off when she answers. */
export const RINGS = [AT.call + 1.3, AT.call + 2.5];
export const PICK_UP = AT.khana;
