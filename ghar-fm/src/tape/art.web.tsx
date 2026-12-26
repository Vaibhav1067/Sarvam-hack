/** Draws one picture of the cassette in a browser, which keeps pictures by itself once they are loaded. */
import { Asset } from "expo-asset";
import { memo, useEffect, useState } from "react";
import { Image, type ImageStyle, type StyleProp } from "react-native";
import { PICTURES, TAPE_ART, type Picture } from "./pictures";
import { artOf, type SkinId } from "./skins";

const load = (names: readonly Picture[]) => Promise.all(names.map(async (name) => {
  const picture = new window.Image();
  picture.src = Asset.fromModule(PICTURES[name]).uri;
  await picture.decode().catch(() => {});
}));
export const loadPlayer = async (id: SkinId) => { await load(artOf(id)); };

export function useArt(player: SkinId | null) {
  const [done, setDone] = useState(false);
  useEffect(() => { if (player && !done) void Promise.all([load(TAPE_ART), loadPlayer(player)]).then(() => setDone(true)); }, [done, player]);
  return done;
}

export const Art = memo(function Art({ name, style }: { name: Picture; style: StyleProp<ImageStyle> }) {
  // Without a width of its own a picture is drawn as large as its file, even where it should just fill its box.
  // The empty edge of a player reaches over the buttons above it, so clicks go through every picture.
  return <Image source={PICTURES[name]} resizeMode="stretch" style={[{ width: "100%", height: "100%", pointerEvents: "none" }, style]} />;
});
