import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { OLD_TAPES, SAMPLE_SHOW } from "../../lib/family";
import { useStore } from "../../lib/store";
import { labelOf } from "../../tape/flight";
import { Tape } from "../../tape/tape";
import { scroller, Spot } from "../../tour/spot";
import { Find } from "../../ui/find";
import { Btn, Cols, Come, Page, Press, Swap, T } from "../../ui/kit";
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
  // On a phone the chosen tape lies further up, so the page goes there to show it.
  const choose = (i: number) => { setPick(i); if (!wide) scroller.view?.scrollTo({ y: 0, animated: true }); };
  const top = <T s={wide ? 32 : 28} w={700} accessibilityRole="header">Your shows</T>;
  const player = (
    <>
      <Animated.View ref={box} collapsable={false} style={[{ marginTop: 16 }, gone]}>
        <Animated.View key={at} entering={FadeIn.duration(260)}><Tape width={broad} label={labelOf(chosen)} lying /></Animated.View>
      </Animated.View>
      <Swap glass id={show ? "plays" : "sample"} style={{ marginTop: 16, width: wide ? broad : undefined }}>
        {show ? <Btn icon="play" label={`Play show ${show.no}`} onPress={() => play(show)} /> : <View style={{ height: 54, borderRadius: 27, backgroundColor: C.mist, alignItems: "center", justifyContent: "center" }}><T w={500} c={C.grey}>A sample tape, only show 12 plays</T></View>}
      </Swap>
    </>
  );
  const search = <Come i={1} style={{ marginTop: 16 }}><Spot id="find"><Find /></Spot></Come>;
  const shelf = (
      <View style={{ gap: 8, marginTop: 16 }}>
        {all.map((tape, i) => <Come key={`${tape.no}-${i}`} i={i}><Spine no={tape.no} title={tape.title} on={i === at} onPress={() => choose(i)} /></Come>)}
      </View>
  );
  if (wide) return <Page tab span={full}>{top}<Cols left={broad} first={player} second={<>{search}{shelf}</>} /></Page>;
  return <Page tab>{top}{player}{search}{shelf}</Page>;
}

/** The back of a tape on the shelf. There is room for two lines on each, so that a long title is never cut and all stay the same height. */
function Spine({ no, title, on, onPress }: { no: number; title: string; on: boolean; onPress: () => void }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = withTiming(on ? 1 : 0, { duration: 200 }); }, [k, on]);
  const ring = useAnimatedStyle(() => ({ opacity: k.value }));
  return (
    <Press radius={12} onPress={onPress} accessibilityLabel={`Show ${no}: ${title}`} accessibilityState={{ selected: on }}>
      <View style={{ height: 64, borderRadius: 12, overflow: "hidden", flexDirection: "row", alignItems: "center", backgroundColor: "#332E3E", boxShadow: "inset 0 1px 0 #8F88A3, 0 2px 3px rgba(26,22,38,0.33)" }}>
        <View style={{ width: 54, alignSelf: "stretch", alignItems: "center", justifyContent: "center", backgroundColor: TINTS[no % TINTS.length] }}><T s={18} w={700} c="#FFFFFF">{no}</T></View>
        <View style={{ flex: 1, height: 50, marginHorizontal: 8, borderRadius: 5, backgroundColor: "#F6F3FA", justifyContent: "center", paddingHorizontal: 10 }}><T s={16} c={C.pen} numberOfLines={2} style={{ fontFamily: FONT.hand, lineHeight: 21 }}>{title}</T></View>
      </View>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 12, boxShadow: `0 0 0 3px ${C.pink}` }, ring]} />
    </Press>
  );
}
