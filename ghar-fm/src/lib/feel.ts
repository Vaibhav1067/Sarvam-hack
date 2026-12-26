/** Small sounds and taps in the hand. */
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

const FILES = { key: require("../../assets/audio/key.wav") as number, door: require("../../assets/audio/door.wav") as number };
type Name = keyof typeof FILES;
type Click = { player: AudioPlayer; /** It stands at its beginning. */ fresh: boolean; /** When it was last played. */ at: number };
const clicks: Partial<Record<Name, Click>> = {};
/** How long each one is heard, in thousandths of a second. */
const LENGTH: Record<Name, number> = { key: 110, door: 180 };

/**
 * Each click is wound back after it was heard, never while it starts. Winding back takes a phone a moment, and a sound
 * that already plays is then heard a second time.
 */
function clickOf(name: Name) {
  const known = clicks[name];
  if (known) return known;
  const player = createAudioPlayer(FILES[name]), click: Click = { player, fresh: true, at: 0 };
  player.volume = 0.5;
  player.addListener("playbackStatusUpdate", (status) => {
    if (!status.didJustFinish) return;
    const played = click.at;
    player.seekTo(0).then(() => { if (click.at === played) click.fresh = true; }, () => {});
  });
  clicks[name] = click;
  return click;
}
function sound(name: Name) {
  try {
    const click = clickOf(name), now = Date.now();
    // The last one can still be heard.
    if (now - click.at < LENGTH[name]) return;
    click.at = now;
    if (click.fresh) { click.fresh = false; click.player.play(); return; }
    click.player.seekTo(0).then(() => { if (click.at === now) click.player.play(); }, () => {});
  } catch { /* a missing click is no problem */ }
}
const phone = Platform.OS !== "web";
const quietly = (work: Promise<unknown>) => void work.catch(() => {});

export const feel = {
  /** Opens the sounds early, so that the first click is not late. */
  load: () => { try { clickOf("key"); clickOf("door"); } catch { /* they are then opened when they are needed */ } },
  tap: () => { if (phone) quietly(Haptics.selectionAsync()); },
  key: () => { sound("key"); if (phone) quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)); },
  door: () => { sound("door"); if (phone) quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Rigid)); },
  good: () => { if (phone) quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)); },
};
