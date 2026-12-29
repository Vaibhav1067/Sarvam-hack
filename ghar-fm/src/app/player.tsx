import { useEffect, useMemo, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { feel } from "../lib/feel";
import { newestShow, setMe, useStore } from "../lib/store";
import { Art, loadPlayer } from "../tape/art";
import { Deck } from "../tape/deck";
import { labelOf } from "../tape/flight";
import type { KeyDef } from "../tape/key";
import { useReels, useRun } from "../tape/reels";
import { ALL, SKINS, type SkinId } from "../tape/skins";
import { HEAD, useSkin } from "../tape/stand";
import { Strip } from "../tape/strip";
import { LOOK } from "../ui/glass";
import { Icon } from "../ui/icons";
import { Head, Page, Press, Swap, T } from "../ui/kit";
import { useWords } from "../lib/words";
import { C, useScreen } from "../ui/theme";

const nothing = () => {};
const KEYS: KeyDef[] = [
  { id: "back", icon: "rew", label: "Back", onPress: nothing }, { id: "play", icon: "pause", label: "Pause", onPress: nothing },
  { id: "next", icon: "ff", label: "Next", onPress: nothing }, { id: "call", icon: "call", label: "Call", tone: "call", onPress: nothing },
];
/** The highest knob or handle, so that every player stands in the same place. */
const OVER = Math.max(...ALL.map((one) => one.over));

export default function Player() {
  const { w, h, top, bottom, wide, full } = useScreen(), mine = useSkin().id, show = useStore(newestShow), words = useWords(), label = useMemo(() => labelOf(show, words), [show, words]);
  const [shown, setShown] = useState<SkinId>(mine), last = useRef(mine), skin = SKINS[shown], reels = useReels(0.3);
  useRun(reels);
  useEffect(() => { reels.speed.value = 1; }, [reels]);
  const pick = (id: SkinId) => {
    if (id === last.current) return;
    last.current = id;
    feel.key();
    setMe({ player: id });
    // It is only shown once its pictures are there, so that it never comes in pieces.
    void loadPlayer(id).then(() => { if (last.current === id) setShown(id); });
  };
  const u = Math.max(0.5, Math.min(0.86, ((h - top - HEAD) * (wide ? 0.86 : 0.52) - 86) / (372 + OVER))), side = Math.min(560, full * 0.52), cell = ((wide ? side : w - 40) - 2 * 10) / 3;
  const now = (
        <Swap id={shown} style={{ alignItems: "center" }}>
          <View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Deck skin={skin} flights={false} u={u} label={label} side="A" reels={reels} keys={KEYS} strip={<Strip skin={skin} on count={show.no} no={show.no} title={show.title} u={u} />} />
          </View>
          <T s={21} w={700} style={{ marginTop: 18 }}>{skin.name}</T>
          <T c={C.grey}>{skin.from}</T>
        </Swap>
  );
  const choices = (
    <>
          <View accessibilityRole="radiogroup" accessibilityLabel="Players" style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {ALL.map((one) => <Choice key={one.id} id={one.id} name={one.name} on={one.id === mine} width={cell} onPress={() => pick(one.id)} />)}
          </View>
          <T s={14} c={C.grey} style={{ textAlign: "center", marginTop: 18 }}>This only changes your phone. Everyone in the family can pick their own.</T>
    </>
  );
  if (wide) return (
    <Page span={full} head={<Head title="Your player" />}>
      <View style={{ flexDirection: "row", gap: 48, marginTop: 10 }}><View style={{ flex: 1, alignItems: "center", paddingTop: OVER * u + 8 }}>{now}</View><View style={{ width: side }}>{choices}</View></View>
    </Page>
  );
  return (
    <Page scroll={false} head={<Head title="Your player" />} style={{ paddingHorizontal: 0, paddingBottom: 0 }}>
      <View style={{ alignItems: "center", paddingTop: OVER * u + 8 }}>
        {now}
      </View>
      <View style={{ flex: 1, marginTop: 14, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden", backgroundColor: LOOK === "solid" ? "#FFFFFF" : "rgba(255,255,255,0.88)" }}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 18, paddingBottom: 24 + bottom }}>
          {choices}
        </ScrollView>
      </View>
    </Page>
  );
}

function Choice({ id, name, on, width, onPress }: { id: SkinId; name: string; on: boolean; width: number; onPress: () => void }) {
  const high = (width - 20) * (410 / 378);
  return (
    <Press quiet onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} aria-checked={on} accessibilityLabel={name} style={{ width }}>
      <View style={{ borderRadius: 20, paddingTop: 10, paddingBottom: 9, alignItems: "center", backgroundColor: on ? "#FFE0EA" : "#F6F3F8", boxShadow: on ? `0 0 0 2.5px ${C.pink}` : "0 0 0 1px rgba(26,22,38,0.06)" }}>
        <Art name={`${id}-thumb`} style={{ width: width - 20, height: high }} />
        <T s={13.5} w={600} numberOfLines={1} style={{ marginTop: 3 }}>{name}</T>
        {on ? <View style={{ position: "absolute", right: 7, top: 7, width: 24, height: 24, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: C.deep, boxShadow: "0 0 0 2px #FFFFFF" }}><Icon name="check" size={14} color="#FFFFFF" /></View> : null}
      </View>
    </Press>
  );
}
