/** The pictures the cassette is made of. */
const TAPE = {
  A: require("../../assets/tape/shell-a.webp") as number,
  B: require("../../assets/tape/shell-b.webp") as number,
  window: require("../../assets/tape/window.webp") as number,
  pack: require("../../assets/tape/pack.webp") as number,
  hub: require("../../assets/tape/hub.webp") as number,
  teeth: require("../../assets/tape/teeth.webp") as number,
  spindle: require("../../assets/tape/spindle.webp") as number,
  shadow: require("../../assets/tape/shadow.webp") as number,
};
/** The still parts of each player: its body, its glass, and a small picture of the whole thing to choose it by. Drawn in ghar-fm-players/parts.html. */
const PLAYERS = {
  "pink-body": require("../../assets/players/pink-body.webp") as number, "pink-lid": require("../../assets/players/pink-lid.webp") as number, "pink-thumb": require("../../assets/players/pink-thumb.webp") as number,
  "hotline-body": require("../../assets/players/hotline-body.webp") as number, "hotline-lid": require("../../assets/players/hotline-lid.webp") as number, "hotline-thumb": require("../../assets/players/hotline-thumb.webp") as number,
  "sports-body": require("../../assets/players/sports-body.webp") as number, "sports-lid": require("../../assets/players/sports-lid.webp") as number, "sports-thumb": require("../../assets/players/sports-thumb.webp") as number,
  "long-body": require("../../assets/players/long-body.webp") as number, "long-lid": require("../../assets/players/long-lid.webp") as number, "long-thumb": require("../../assets/players/long-thumb.webp") as number,
  "slant-body": require("../../assets/players/slant-body.webp") as number, "slant-lid": require("../../assets/players/slant-lid.webp") as number, "slant-thumb": require("../../assets/players/slant-thumb.webp") as number,
  "clear-body": require("../../assets/players/clear-body.webp") as number, "clear-lid": require("../../assets/players/clear-lid.webp") as number, "clear-thumb": require("../../assets/players/clear-thumb.webp") as number,
  "round-body": require("../../assets/players/round-body.webp") as number, "round-lid": require("../../assets/players/round-lid.webp") as number, "round-thumb": require("../../assets/players/round-thumb.webp") as number,
  "big-body": require("../../assets/players/big-body.webp") as number, "big-lid": require("../../assets/players/big-lid.webp") as number, "big-thumb": require("../../assets/players/big-thumb.webp") as number,
  "orange-body": require("../../assets/players/orange-body.webp") as number, "orange-lid": require("../../assets/players/orange-lid.webp") as number, "orange-thumb": require("../../assets/players/orange-thumb.webp") as number,
  "dial-body": require("../../assets/players/dial-body.webp") as number, "dial-lid": require("../../assets/players/dial-lid.webp") as number, "dial-thumb": require("../../assets/players/dial-thumb.webp") as number,
  "recorder-body": require("../../assets/players/recorder-body.webp") as number, "recorder-lid": require("../../assets/players/recorder-lid.webp") as number, "recorder-thumb": require("../../assets/players/recorder-thumb.webp") as number,
  "long-glass": require("../../assets/players/long-glass.webp") as number,
};
export const PICTURES = { ...TAPE, ...PLAYERS };
export type Picture = keyof typeof PICTURES;
export const TAPE_ART = Object.keys(TAPE) as (keyof typeof TAPE)[];
export const isPlayerArt = (name: Picture) => name in PLAYERS;
