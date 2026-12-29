import { router, useFocusEffect, useIsFocused } from "expo-router";
import { useCallback, useMemo, useRef, type ComponentRef } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { clock, lengthOf, piecesOf, type Show } from "../../lib/family";
import { needsCall, newestShow, nextNumber, refresh, setMe, useStore } from "../../lib/store";
import { speakTo, useWords } from "../../lib/words";
import { M, REST } from "../../tape/motion";
import { flyIn, labelOf } from "../../tape/flight";
import { useStand } from "../../tape/stand";
import { Tape } from "../../tape/tape";
import { Spot, useAct } from "../../tour/spot";
import { openTour } from "../../tour/tour";
import { AskCard, faceFor } from "../../ui/askcard";
import { Runner } from "../../tour/runner";
import { Face } from "../../ui/face";
import { Icon } from "../../ui/icons";
import { Btn, Card, Cols, Come, Page, Pill, Press, Round, T, useNow } from "../../ui/kit";
import { C, tapeOn, useScreen } from "../../ui/theme";
import { Wave } from "../../ui/wave";
import { LangRow } from "../../ui/langrow";
import { Things } from "../../ui/things";

/** Lifts the tape off this page and flies it into the player. */
export function usePlay() {
  const stand = useStand(), box = useRef<ComponentRef<typeof View>>(null);
  const gone = useAnimatedStyle(() => ({ opacity: M.phase.value === REST ? 1 : 0 }));
  // The button answers in the hand. The one click comes when the tape is in the player.
  const play = (show: Show) => box.current?.measureInWindow((x, y, width, height) => void flyIn(show, { x, y, width, height }, stand));
  return { box, gone, play };
}

export default function Home() {
  const show = useStore(newestShow), me = useStore((s) => s.me), free = useStore((s) => s.free), notes = useStore((s) => s.notes), next = useStore(nextNumber);
  const { w, full, wide } = useScreen(), { box, gone, play } = usePlay(), now = useNow();
  // The handwriting on the tape is written again when the language has come.
  useWords();
  const focused = useIsFocused();
  const voiced = show.voiced[me.lang] ?? Object.values(show.voiced)[0]!;
  const pieces = useMemo(() => piecesOf(show, voiced, me.lang, "A"), [show, voiced, me.lang]), total = lengthOf(pieces);
  useFocusEffect(useCallback(() => { void refresh(); }, []));
  const fresh = notes.filter((note) => !show.items.some((item) => item.id === note.id) && (show.sample || Date.parse(note.made) > now - 6048e5));
  const worried = needsCall(notes, me.id, now)[0];
  useAct("play", () => play(show));
  useAct("language", async () => { const lang = me.lang === "hi-IN" ? "ta-IN" : "hi-IN"; setMe({ lang }); await speakTo(lang); });
  const callWorried = () => { if (worried) router.push({ pathname: "/call", params: { name: worried.name, face: faceFor(worried.name), reason: "Their note sounded serious", question: "Is everything all right now?" } }); };
  useAct("worried", worried ? callWorried : null);
  const top = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View style={{ flex: 1 }}><T s={wide ? 32 : 28} w={700} accessibilityRole="header">This week's show</T><T s={wide ? 16.5 : 15} c="#5E3F50">{show.sample || me.demo ? "The Sharma family, a sample" : "Your family"}</T></View>
      {wide ? null : <Press accessibilityLabel="Your profile" onPress={() => router.push("/profile")}><Face id={me.face} size={46} free={free > now} /></Press>}
    </View>
  );
  const broad = wide ? tapeOn(full) : w - 40;
  const tape = (
    <>
      <Spot id="tape" style={{ marginTop: wide ? 18 : 12 }}><Press accessibilityLabel={`Play show ${show.no}: ${show.title}`} onPress={() => play(show)}>
        <Animated.View ref={box} collapsable={false} style={gone}><Tape width={broad} label={labelOf(show)} lying /></Animated.View>
      </Press></Spot>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18, width: wide ? broad : undefined }}>
        <Round quiet icon="play" label="Play this week's show" size={56} tint={C.ink} onPress={() => play(show)} />
        <Wave pieces={pieces} total={total} pos={total} />
        <T s={14} w={500} style={{ fontVariant: ["tabular-nums"] }}>{clock(total)}</T>
      </View>
    </>
  );
  const langs = me.demo ? <Come style={{ marginTop: 18 }}><Spot id="langs"><Card style={{ gap: 11 }}><T s={17} w={600}>Hear it in your language</T><LangRow /></Card></Spot></Come> : null;
  const around = wide ? null : (
    <Press accessibilityLabel="Show me around" onPress={openTour} style={{ marginBottom: 10 }}>
      <Card style={{ flexDirection: "row", alignItems: "center", gap: 32, paddingVertical: 14 }}>{focused ? <Runner size={52} /> : <View style={{ width: 52, height: 52 }} />}<View style={{ flex: 1 }}><T s={17} w={600}>Show me around</T><T c={C.grey}>Runner shows you everything</T></View><Icon name="next" size={20} /></Card>
    </Press>
  );
  const everything = me.demo ? (
    <>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: wide ? 34 : 20, marginBottom: wide ? 14 : 10 }}>
        <View style={{ flex: 1 }}><T s={wide ? 22 : 18} w={wide ? 700 : 600}>Try everything</T><T c={C.grey}>This is a demo family. Nothing is stored.</T></View>
        <Btn small label="Sign up" onPress={() => router.push("/join")} />
      </View>
      {around}
      <Things show={show} />
    </>
  ) : null;
  const news = (
    <>
      {fresh.length ? (
        <Come style={{ marginTop: 16 }}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}><T s={17} w={600}>{fresh.length === 1 ? "1 new voice note" : `${fresh.length} new voice notes`}</T><T c={C.grey}>Enough for show {next}</T></View>
            <Btn small label={`Make show ${next}`} onPress={() => router.push({ pathname: "/sent", params: { make: "1" } })} />
          </Card>
        </Come>
      ) : null}
      {worried ? (
        <Come style={{ marginTop: 16 }}><Spot id="worried">
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Face id={faceFor(worried.name)} size={50} />
            <View style={{ flex: 1 }}><T s={17} w={600}>{worried.name} may need you</T><T c={C.grey}>Their note sounded serious. Call today.</T></View>
            <Btn small tone="call" icon="call" label="Call" accessibilityLabel={`Call ${worried.name}`} onPress={callWorried} />
          </Card>
        </Spot></Come>
      ) : null}
    </>
  );
  const ask = <Come i={1} style={{ marginTop: 16 }}><AskCard show={show} me={me.name} /></Come>;
  const weekly = (
    <Come i={2} style={{ marginTop: 20 }}>
      <Press onPress={() => { router.push({ pathname: "/record", params: { prompt: "What was your first job?" } }); }} accessibilityLabel="Answer the question of the week">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View style={{ flex: 1 }}><T s={14} c={C.grey}>Question of the week</T><T s={17} w={600}>What was your first job?</T></View>
          <Pill label="Answer" />
        </View>
      </Press>
    </Come>
  );
  const others = me.demo ? null : <View style={{ marginTop: wide ? 34 : 22 }}>{around}<Things show={show} /></View>;
  if (wide) return (
    <Page tab span={full}>
      {top}
      <Cols left={broad} first={tape} second={<View style={{ marginTop: 2 }}>{news}{ask}{langs}{weekly}</View>} />
      {everything}{others}
    </Page>
  );
  return <Page tab>{top}{tape}{news}{langs}{everything}{ask}{weekly}{others}</Page>;
}
