import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, type ComponentRef } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { clock, lengthOf, piecesOf, type Show } from "../../lib/family";
import { needsCall, newestShow, nextNumber, refresh, useStore } from "../../lib/store";
import { M, REST } from "../../tape/motion";
import { flyIn, labelOf } from "../../tape/flight";
import { useStand } from "../../tape/stand";
import { Tape } from "../../tape/tape";
import { AskCard, faceFor } from "../../ui/askcard";
import { Face } from "../../ui/face";
import { Btn, Card, Come, Page, Pill, Press, Round, T, useNow } from "../../ui/kit";
import { C, useScreen } from "../../ui/theme";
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
  const { w } = useScreen(), { box, gone, play } = usePlay(), now = useNow();
  const voiced = show.voiced[me.lang] ?? Object.values(show.voiced)[0]!;
  const pieces = useMemo(() => piecesOf(show, voiced, me.lang, "A"), [show, voiced, me.lang]), total = lengthOf(pieces);
  useFocusEffect(useCallback(() => { void refresh(); }, []));
  const fresh = notes.filter((note) => !show.items.some((item) => item.id === note.id) && (show.sample || Date.parse(note.made) > now - 6048e5));
  const worried = needsCall(notes, me.id, now)[0];
  return (
    <Page tab>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ flex: 1 }}><T s={28} w={700} accessibilityRole="header">This week's show</T><T c="#5E3F50">{show.sample || me.demo ? "The Sharma family, a sample" : "Your family"}</T></View>
        <Press accessibilityLabel="Your profile" onPress={() => router.push("/profile")}><Face id={me.face} size={46} free={free > now} /></Press>
      </View>
      <Press accessibilityLabel={`Play show ${show.no}: ${show.title}`} onPress={() => play(show)} style={{ marginTop: 12 }}>
        <Animated.View ref={box} collapsable={false} style={gone}><Tape width={w - 40} label={labelOf(show)} lying /></Animated.View>
      </Press>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 18 }}>
        <Round quiet icon="play" label="Play this week's show" size={56} tint={C.ink} onPress={() => play(show)} />
        <Wave pieces={pieces} total={total} pos={total} />
        <T s={14} w={500} style={{ fontVariant: ["tabular-nums"] }}>{clock(total)}</T>
      </View>
      {me.demo ? (
        <>
          <Come style={{ marginTop: 18 }}><Card style={{ gap: 11 }}><T s={17} w={600}>Hear it in your language</T><LangRow /></Card></Come>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 20, marginBottom: 10 }}>
            <View style={{ flex: 1 }}><T s={18} w={600}>Try everything</T><T c={C.grey}>This is a demo family. Nothing is stored.</T></View>
            <Btn small label="Sign up" onPress={() => router.push("/join")} />
          </View>
          <Things show={show} />
        </>
      ) : null}
      {fresh.length ? (
        <Come style={{ marginTop: 16 }}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}><T s={17} w={600}>{fresh.length === 1 ? "1 new voice note" : `${fresh.length} new voice notes`}</T><T c={C.grey}>Enough for show {next}</T></View>
            <Btn small label={`Make show ${next}`} onPress={() => router.push({ pathname: "/sent", params: { make: "1" } })} />
          </Card>
        </Come>
      ) : null}
      {worried ? (
        <Come style={{ marginTop: 16 }}>
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Face id={faceFor(worried.name)} size={50} />
            <View style={{ flex: 1 }}><T s={17} w={600}>{worried.name} may need you</T><T c={C.grey}>Their note sounded serious. Call today.</T></View>
            <Btn small tone="call" icon="call" label="Call" accessibilityLabel={`Call ${worried.name}`} onPress={() => router.push({ pathname: "/call", params: { name: worried.name, face: faceFor(worried.name), reason: "Their note sounded serious", question: "How are you feeling now?" } })} />
          </Card>
        </Come>
      ) : null}
      <Come i={1} style={{ marginTop: 16 }}><AskCard show={show} me={me.name} /></Come>
      <Come i={2} style={{ marginTop: 20 }}>
        <Press onPress={() => { router.push({ pathname: "/record", params: { prompt: "What was your first job?" } }); }} accessibilityLabel="Answer the question of the week">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}><T s={14} c={C.grey}>Question of the week</T><T s={17} w={600}>What was your first job?</T></View>
            <Pill label="Answer" />
          </View>
        </Press>
      </Come>
      {me.demo ? null : <View style={{ marginTop: 22 }}><Things show={show} /></View>}
    </Page>
  );
}
