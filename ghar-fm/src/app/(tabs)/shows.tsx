import { useState } from "react";
import { View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { OLD_TAPES, SAMPLE_SHOW } from "../../lib/family";
import { useStore } from "../../lib/store";
import { labelOf } from "../../tape/flight";
import { Tape } from "../../tape/tape";
import { Spot } from "../../tour/spot";
import { Find } from "../../ui/find";
import { Btn, Cols, Come, Page, Press, T } from "../../ui/kit";
import { C, FONT, useScreen, tapeOn } from "../../ui/theme";
import { usePlay } from "./home";
import { useOwnWords } from "../../lib/own";

const TINTS = ["#C92A63", "#A84B00", "#1F746A", "#2F5FC4", "#8457B8"];

export default function Shows() {
  const mine = useStore((s) => s.shows), { w, full, wide } = useScreen(), { box, gone, play } = usePlay();
  const playable = [...mine, SAMPLE_SHOW], all = [...playable, ...OLD_TAPES], [pick, setPick] = useState(0);
  const at = Math.min(pick, all.length - 1), chosen = all[at]!, show = playable[at];
  useOwnWords(mine.slice(0, 6).map((one) => one.title));
  const broad = wide ? tapeOn(full) : w - 40;
  const top = <T s={wide ? 32 : 28} w={700} accessibilityRole="header">Your shows</T>;
  const player = (
    <>
      <Animated.View ref={box} collapsable={false} style={[{ marginTop: wide ? 18 : 12 }, gone]}>
        <Animated.View key={at} entering={FadeIn.duration(260)}><Tape width={broad} label={labelOf(chosen)} lying /></Animated.View>
      </Animated.View>
      <View style={{ marginTop: 18, width: wide ? broad : undefined }}>
        {show ? <Btn icon="play" label={`Play show ${show.no}`} onPress={() => play(show)} /> : <View style={{ height: 54, borderRadius: 27, backgroundColor: C.mist, alignItems: "center", justifyContent: "center" }}><T w={500} c={C.grey}>A sample tape, only show 12 plays</T></View>}
      </View>
    </>
  );
  const search = <Come i={1} style={{ marginTop: 18 }}><Spot id="find"><Find /></Spot></Come>;
  const shelf = (
      <View style={{ gap: 7, marginTop: 18 }}>
        {all.map((tape, i) => (
          <Come key={`${tape.no}-${i}`} i={i}>
            <Press onPress={() => setPick(i)} accessibilityLabel={`Show ${tape.no}: ${tape.title}`} accessibilityState={{ selected: i === at }}>
              <View style={{ height: 58, borderRadius: 10, overflow: "hidden", flexDirection: "row", alignItems: "center", backgroundColor: "#332E3E", boxShadow: i === at ? `0 0 0 3px ${C.pink}, 0 3px 6px rgba(26,22,38,0.35)` : "inset 0 1px 0 #8F88A3, 0 2px 3px rgba(26,22,38,0.33)" }}>
                <View style={{ width: 54, alignSelf: "stretch", alignItems: "center", justifyContent: "center", backgroundColor: TINTS[tape.no % TINTS.length] }}><T s={18} w={700} c="#FFFFFF">{tape.no}</T></View>
                <View style={{ flex: 1, height: 42, marginHorizontal: 10, borderRadius: 4, backgroundColor: "#F6F3FA", justifyContent: "center", paddingHorizontal: 10 }}><T s={16} c={C.pen} numberOfLines={1} style={{ fontFamily: FONT.hand, lineHeight: 26 }}>{tape.title}</T></View>
              </View>
            </Press>
          </Come>
        ))}
      </View>
  );
  if (wide) return <Page tab span={full}>{top}<Cols left={broad} first={player} second={<>{search}{shelf}</>} /></Page>;
  return <Page tab>{top}{player}{search}{shelf}</Page>;
}
