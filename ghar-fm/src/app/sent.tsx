import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { View } from "react-native";
import Animated, { FadeInDown, useAnimatedStyle } from "react-native-reanimated";
import { feel } from "../lib/feel";
import type { Feeling, Show } from "../lib/family";
import { languageName } from "../lib/languages";
import { pending } from "../lib/pending";
import { makeShow, nextNumber, sendNote, useStore, type Kept, type Note, type Recording, type SendStep, type ShowStep } from "../lib/store";
import { flyIn, labelOf } from "../tape/flight";
import { M, REST } from "../tape/motion";
import { useReels, useRun } from "../tape/reels";
import { useStand } from "../tape/stand";
import { Tape } from "../tape/tape";
import { Icon } from "../ui/icons";
import { Btn, Card, Dots, Page, Problem, T } from "../ui/kit";
import { Cipher, Lock } from "../ui/lockup";
import { C } from "../ui/theme";
import { textsOf, useOwnWords } from "../lib/own";

type At = SendStep | ShowStep | "ready";
const SENDING: [SendStep, string][] = [["hearing", "Writing down your words"], ["locking", "Locking it with your family's key"], ["saved", "Saved, and only your family can open it"]];
const MAKING: [ShowStep | "ready", string][] = [["writing", "The host is writing the show"], ["speaking", "Putting it in your language"], ["locking", "Locking the show"], ["ready", "Your show is on tape"]];

/** Nothing leaves the phone in the demo, so it does not say so. */
const DEMO_SENDING: [SendStep, string][] = [SENDING[0]!, ["locking", "Putting it on the tape"], ["saved", "Ready. The demo stores nothing"]];
/** What Sarvam Prism heard in a note, and what the station does about it. */
const HEARD: Record<Feeling["mood"], [string, string]> = {
  happy: ["Prism heard good news", "Nothing to worry about, so it plays in its turn."],
  ordinary: ["Prism heard everyday news", "Nobody needs to hurry. It waits for the next show."],
  serious: ["Prism heard something serious", "The host will be gentle and make no jokes about it."],
};
const DEMO_MAKING = MAKING.map(([id, text]) => [id, id === "locking" ? "Winding the tape" : text] as [ShowStep | "ready", string]);

function Steps<S extends string>({ list, at }: { list: [S, string][]; at: S }) {
  const now = list.findIndex(([id]) => id === at), last = list.length - 1;
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
      {list.map(([id, text], i) => {
        const done = i < now || (i === now && i === last);
        return (
          <View key={id} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 28, opacity: i > now ? 0.4 : 1 }}>
            <View style={{ width: 28, height: 28, borderRadius: 14, alignItems: "center", justifyContent: "center", backgroundColor: done ? C.call : "transparent" }}>{done ? <Icon name="check" size={16} color="#FFFFFF" /> : i === now ? <Dots /> : null}</View>
            <T s={16} w={i === now ? 600 : 400} style={{ flex: 1 }}>{text}</T>
          </View>
        );
      })}
    </View>
  );
}

export default function Sent() {
  const { make } = useLocalSearchParams<{ make?: string }>(), me = useStore((s) => s.me), no = useStore(nextNumber), stand = useStand(), { w } = stand;
  const [at, setAt] = useState<At>(make ? "writing" : "hearing"), [note, setNote] = useState<Note | Kept<Note> | null>(null), [stored, setStored] = useState(""), [show, setShow] = useState<Show | null>(null), [problem, setProblem] = useState<string | null>(null);
  const reels = useReels(0.06), box = useRef<ComponentRef<typeof View>>(null), work = useRef<Recording | null>(null), begun = useRef(false);
  useRun(reels);
  const making = MAKING.some(([id]) => id === at) && at !== "locking" ? true : show !== null || at === "writing" || at === "speaking" || (at === "locking" && note !== null && "id" in note) || (!!make && !problem);
  const busy = !problem && at !== "saved" && at !== "ready";
  useEffect(() => { reels.speed.value = busy ? 1.6 : 0; }, [busy, reels]);

  const send = useCallback(async () => {
    if (!work.current) return;
    setProblem(null);
    try { setNote(await sendNote(work.current, (step, got, body) => { if (body) setStored(body.slice(0, 180)); if (got) setNote(got); setAt(step); })); feel.good(); } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); }
  }, []);
  const build = useCallback(async () => {
    setProblem(null);
    setAt("writing");
    try { setShow(await makeShow(setAt)); setAt("ready"); feel.good(); } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); }
  }, []);
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    work.current = pending.now;
    pending.now = null;
    if (!make && !work.current) { router.replace("/home"); return; }
    setTimeout(() => void (make ? build() : send()), 0);
  }, [build, make, send]);

  useOwnWords(show ? textsOf(show) : []);
  const label = show ? labelOf(show) : { lines: [making ? "This week at home" : `${me.name}'s track`, note?.ask ? `and one for ${note.ask}` : ""] as [string, string], show: `Ghar FM, show ${show ? no - 1 : no}`, date: "This week" };
  const gone = useAnimatedStyle(() => ({ opacity: M.phase.value === REST ? 1 : 0 }));
  const play = () => { if (show) box.current?.measureInWindow((x, y, width, height) => void flyIn(show, { x, y, width, height }, stand)); };
  const failedMaking = making && !!problem;
  return (
    <Page foot={
      show ? <><Btn icon="play" label={`Play show ${show.no}`} onPress={play} /><Btn tone="light" label="Back to home" onPress={() => router.replace("/home")} /></>
        : problem ? <><Btn label="Try again" onPress={() => void (failedMaking ? build() : send())} /><Btn tone="light" label="Back to home" onPress={() => router.replace("/home")} /></>
          : at === "saved" ? <><Btn icon="shows" label={`Make show ${no} now`} onPress={() => void build()} /><Btn tone="light" label="Back to home" onPress={() => router.replace("/home")} /></> : null
    }>
      <Animated.View ref={box} collapsable={false} style={[{ marginTop: 6 }, gone]}><Tape width={w - 40} label={label} reels={reels} lying /></Animated.View>
      <T s={28} w={700} style={{ marginTop: 24 }} accessibilityRole="header">{show ? "Your show is ready" : making ? `Making show ${no}` : at === "saved" ? "You're on the next show" : "Sending your note"}</T>
      <View style={{ marginTop: 14, gap: 16 }}>
        {problem ? <Problem>{problem}</Problem> : making ? <Steps list={me.demo ? DEMO_MAKING : MAKING} at={at as ShowStep | "ready"} /> : <Steps list={me.demo ? DEMO_SENDING : SENDING} at={at as SendStep} />}
        {!making && note ? (
          <Animated.View entering={FadeInDown.duration(320)}>
            <Card style={{ gap: 8 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1 }}><T c={C.grey}>{at === "saved" && !me.demo ? "What we store" : `You spoke ${languageName(note.spoken)}`}</T></View>{me.demo ? null : <Lock shut={at === "saved"} size={40} />}
              </View>
              <Cipher plain={note.text} locked={stored} shut={at === "saved" && !me.demo} lines={3} />
              {note.en !== note.text ? <T c={C.grey}>In English: {note.en}</T> : null}
            </Card>
          </Animated.View>
        ) : null}
        {!making && note?.feeling && !note.feeling.worried ? (
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Icon name="heart" size={24} color={C.deep} /><View style={{ flex: 1 }}><T w={600}>{HEARD[note.feeling.mood][0]}</T><T c={C.grey}>{HEARD[note.feeling.mood][1]}</T></View></Card>
        ) : null}
        {!making && note?.feeling?.worried ? (
          <Card style={{ gap: 4 }}><T c={C.deep} w={600}>Sarvam Prism noticed this</T><T s={17} w={600}>It sounds like you may need someone</T><T c={C.grey} style={{ lineHeight: 21 }}>{me.demo ? "In your own family, everyone would now be asked to call you first." : "Your family sees that on their phones and is asked to call you first. In danger, call 112 now."}</T></Card>
        ) : null}
        {at === "saved" && !making ? <T c={C.grey}>Everyone hears your real voice first, then your words in their language.</T> : null}
        {show ? <T s={17} c={C.grey}>{show.title}. When it ends, it tells you who to call: {show.call.name}.</T> : null}
      </View>
    </Page>
  );
}
