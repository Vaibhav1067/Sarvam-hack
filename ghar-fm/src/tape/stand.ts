/** The player this person chose, and where it stands on the screen. */
import { useStore } from "../lib/store";
import { useScreen } from "../ui/theme";
import { skinOf, type Skin } from "./skins";

/** The line with the way back and the title, above the player. */
export const HEAD = 44;
export const useSkin = () => skinOf(useStore((s) => s.me.player));

export type Stand = ReturnType<typeof useScreen> & { skin: Skin };
/** A player with knobs or a handle on top stands a little lower, so that they stay clear of the title. */
export function useStand(): Stand {
  const screen = useScreen(), skin = useSkin();
  if (screen.wide) {
    const u = Math.min(screen.u, Math.max(0.74, (screen.h - screen.top - HEAD - 56) / (372 + skin.over))), free = screen.h - screen.top - HEAD - (372 + skin.over) * u;
    return { ...screen, u, deck: screen.top + HEAD + skin.over * u + Math.max(10, free / 2 - 14), skin };
  }
  const u = Math.min(screen.u, Math.max(0.82, (screen.h - screen.top - 330) / (372 + skin.over)));
  return { ...screen, u, deck: Math.max(screen.deck, screen.top + HEAD + 4 + skin.over * u), skin };
}
