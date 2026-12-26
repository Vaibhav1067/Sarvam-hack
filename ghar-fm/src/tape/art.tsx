/**
 * Draws one picture of the cassette on a phone. A normal picture is fetched and unpacked again each time it is put on a
 * screen, and until then the grey body behind it shows. So all of them are unpacked once, at the start, and kept.
 */
import { Image, type ImageRef } from "expo-image";
import { memo, useEffect, useState } from "react";
import { PixelRatio, type ImageStyle, type StyleProp } from "react-native";
import { isPlayerArt, PICTURES, TAPE_ART, type Picture } from "./pictures";
import { artOf, type SkinId } from "./skins";

/** The widest each one is ever drawn, in points. Unpacking to that size keeps small parts smooth. */
const WIDEST: Partial<Record<Picture, number>> = { window: 200, pack: 130, hub: 44, teeth: 44, spindle: 24, shadow: 460 };
const widest = (name: Picture) => WIDEST[name] ?? (name.endsWith("-body") ? 468 : 400);
const ready: Partial<Record<Picture, ImageRef>> = {};

async function unpack(names: readonly Picture[]) {
  await Promise.all(names.map(async (name) => {
    try { ready[name] ??= await Image.loadAsync(PICTURES[name], { maxWidth: PixelRatio.getPixelSizeForLayoutSize(widest(name)) }); } catch { /* it is then fetched when it is drawn */ }
  }));
}

/** Gets one player ready. The one before it is let go, because each takes up several megabytes. */
export async function loadPlayer(id: SkinId) {
  const names = artOf(id);
  await unpack(names);
  for (const name of Object.keys(ready) as Picture[]) if (isPlayerArt(name) && !names.includes(name)) delete ready[name];
}

/** `player` is the one to start with, or null while that is not known yet. */
export function useArt(player: SkinId | null) {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!player || done) return;
    // A slow line must not keep the app shut: a picture that comes too late is simply fetched where it is drawn.
    const late = setTimeout(() => setDone(true), 6000);
    void Promise.all([unpack(TAPE_ART), loadPlayer(player)]).then(() => { clearTimeout(late); setDone(true); });
    return () => clearTimeout(late);
  }, [done, player]);
  return done;
}

export const Art = memo(function Art({ name, style }: { name: Picture; style: StyleProp<ImageStyle> }) {
  return <Image source={ready[name] ?? PICTURES[name]} contentFit="fill" style={style} pointerEvents="none" accessible={false} />;
});
