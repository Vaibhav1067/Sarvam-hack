import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import { View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { feel } from "../lib/feel";
import type { Feeling, Show } from "../lib/family";
import { languageName } from "../lib/languages";
import { pending, sampleNote } from "../lib/pending";
import { Spot, useAct } from "../tour/spot";
import { makeShow, nextNumber, sendNote, useStore, type Kept, type Note, type SendStep, type ShowStep } from "../lib/store";
import { flyIn, labelOf } from "../tape/flight";
import { M, REST } from "../tape/motion";
import { useReels, useRun } from "../tape/reels";
import { useStand } from "../tape/stand";
import { Tape } from "../tape/tape";
import { Icon } from "../ui/icons";
import { Badge, Btn, Card, Dots, Head, Page, Press, Problem, Soon, Swap, T } from "../ui/kit";
import { Cipher, Lock } from "../ui/lockup";
import { C, tapeOn } from "../ui/theme";
import { textsOf, useOwnWords } from "../lib/own";

type At = SendStep | ShowStep | "ready";
const SENDING: [SendStep, string][] = [["hearing", "Writing down your words"], ["locking", "Locking it with your family's key"], ["saved", "Saved, and only your family can open it"]];
const MAKING: [ShowStep | "ready", string][] = [["writing", "The host is writing the show"], ["speaking", "Putting it in your language"], ["locking", "Locking the show"], ["ready", "Your show is on tape"]];

/** Nothing leaves the phone in the demo, so it does not say so. */
const DEMO_SENDING: [SendStep, string][] = [SENDING[0]!, ["locking", "Putting it on the tape"], ["saved", "Ready. The demo stores nothing"]];
/** What Sarvam Prism heard in a note, and what the station does about it. */
const HEARD: Partial<Record<Feeling["mood"], [string, string]>> = {
  happy: ["Prism heard good news", "Nothing to worry about, so it plays in its turn."],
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

/** Sending is quick, and what was said matters more. So its three steps take turns on one line, under a bar that fills. */
function Now<S extends string>({ list, at }: { list: [S, string][]; at: S }) {
  const now = Math.max(0, list.findIndex(([id]) => id === at)), done = now === list.length - 1;
  return (
    <View accessibilityLiveRegion="polite" style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 6 }}>{list.map(([id], i) => <Part key={id} full={done || i < now} now={i === now} />)}</View>
      <Swap id={String(now)} style={{ flexDirection: "row", alignItems: "center", gap: 8, minHeight: 24 }}>{done ? <Icon name="check" size={18} color={C.call} /> : null}<T s={16} w={600} c={done ? C.call : C.ink} style={{ flex: 1 }}>{list[now]![1]}</T></Swap>
    </View>
  );
}
function Part({ full, now }: { full: boolean; now: boolean }) {
  const k = useSharedValue(0);
  // The bar of the step at work creeps on without getting to its end, for nobody knows how long it takes.
  useEffect(() => { k.value = withTiming(full ? 1 : now ? 0.7 : 0, { duration: full ? 260 : 2600, easing: Easing.out(Easing.quad) }); }, [full, k, now]);
  const fill = useAnimatedStyle(() => ({ width: `${k.value * 100}%` }));
  return <View style={{ flex: 1, height: 6, borderRadius: 3, overflow: "hidden", backgroundColor: "rgba(26,22,38,0.1)" }}><Animated.View style={[{ height: 6, borderRadius: 3, backgroundColor: C.call }, fill]} /></View>;
}

export default function Sent() {
  const { make, sample } = useLocalSearchParams<{ make?: string; sample?: string }>(), me = useStore((s) => s.me), no = useStore(nextNumber), stand = useStand(), { w, wide, full, h } = stand;
  const [at, setAt] = useState<At>(make ? "writing" : "hearing"), [note, setNote] = useState<Note | Kept<Note> | null>(null), [stored, setStored] = useState(""), [show, setShow] = useState<Show | null>(null), [problem, setProblem] = useState<string | null>(null);
  const reels = useReels(0.06), box = useRef<ComponentRef<typeof View>>(null), work = useRef<typeof pending.now>(null), [who, setWho] = useState(""), begun = useRef(false);
  useRun(reels);
  const making = MAKING.some(([id]) => id === at) && at !== "locking" ? true : show !== null || at === "writing" || at === "speaking" || (at === "locking" && note !== null && "id" in note) || (!!make && !problem);
  const busy = !problem && at !== "saved" && at !== "ready";
  useEffect(() => { reels.speed.value = busy ? 1.6 : 0; }, [busy, reels]);

  const send = useCallback(async () => {
    if (!work.current) return;
    setProblem(null);
    try { setNote(await sendNote(work.current, (step, got, body) => { if (body) setStored(body.slice(0, 180)); if (got) setNote(got); setAt(step); }, work.current.from ? { family: null, me: work.current.from } : undefined)); feel.good(); } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); }
  }, []);
  const build = useCallback(async () => {
    setProblem(null);
    setAt("writing");
    try { setShow(await makeShow(setAt)); setAt("ready"); feel.good(); return true; } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); return false; }
  }, []);
  useEffect(() => {
    if (begun.current) return;
    begun.current = true;
    const from = pending.now;
    pending.now = null;
    if (!make && !from && !(sample && me.demo)) { router.replace("/home"); return; }
    void (async () => {
      if (make) return build();
      try { work.current = from ?? (await sampleNote()); } catch { setProblem("No connection. Check the internet and try again."); return; }
      setWho(work.current.from?.name ?? "");
      return send();
    })();
  }, [build, make, me.demo, sample, send]);
  useAct("make", at === "saved" && !making ? async () => (await build()) : null);

  useOwnWords(show ? textsOf(show) : []);
  const label = show ? labelOf(show) : { lines: [making ? "This week at home" : `${who || me.name}'s track`, note?.ask ? `and one for ${note.ask}` : ""] as [string, string], show: `Ghar FM, show ${show ? no - 1 : no}`, date: "This week" };
  const gone = useAnimatedStyle(() => ({ opacity: M.phase.value === REST ? 1 : 0 }));
  const play = () => { if (show) box.current?.measureInWindow((x, y, width, height) => void flyIn(show, { x, y, width, height }, stand)); };
  const failedMaking = making && !!problem;
  // The same button from the first moment on, so nothing moves. It waits while a note is on its way.
  const silent = !!problem?.startsWith("We could not hear any words");
  const foot = (
    <>
      {show ? <Btn icon="play" label={`Play show ${show.no}`} onPress={play} /> : silent && !who ? <Btn icon="mic" label="Record it again" onPress={() => router.replace({ pathname: "/record", params: work.current?.prompt ? { prompt: work.current.prompt } : {} })} /> : problem ? <Btn label="Try again" onPress={() => void (failedMaking ? build() : send())} /> : <Btn icon="shows" label={`Make show ${no} now`} busy={busy} onPress={() => void build()} />}
      <Press radius={22} disabled={busy && !making} accessibilityLabel="Back to home" onPress={() => router.replace("/home")} style={{ alignSelf: "center" }}><View style={{ minHeight: 44, paddingHorizontal: 20, justifyContent: "center" }}><T s={16} w={600} c={C.grey}>Back to home</T></View></Press>
    </>
  );
  const head = <Head title={who || making ? "This week's show" : "Your voice note"} />;
  const tape = <Animated.View ref={box} collapsable={false} style={[{ marginTop: wide ? 0 : 14, alignSelf: "center" }, gone]}><Tape width={wide ? tapeOn(full) : Math.max(210, Math.min(w - 40, Math.round(h * 0.31)))} label={label} reels={reels} lying /></Animated.View>;
  const words = (
    <>
      <Spot id="steps">
      <T s={28} w={700} style={{ marginTop: wide ? 0 : 24 }} accessibilityRole="header">{show ? "Your show is ready" : making ? `Making show ${no}` : at === "saved" ? (who ? `${who} is on the next show` : "You're on the next show") : who ? `${who} sent a voice note` : "Sending your note"}</T>
      <View style={{ marginTop: 12, gap: 16 }}>
        {problem ? <Problem>{problem}</Problem> : making ? <Steps list={me.demo ? DEMO_MAKING : MAKING} at={at as ShowStep | "ready"} /> : <Now list={(me.demo ? DEMO_SENDING : SENDING).map(([id, text]) => [id, id === "hearing" && who ? `Writing down ${who}'s words` : text])} at={at as SendStep} />}
        {show ? <T s={17} c={C.grey}>{show.title}. When it ends, it tells you who to call: {show.call.name}.</T> : null}
      </View>
      </Spot>
      {making ? null : <Spot id="heard" style={{ marginTop: 16, gap: 12 }}>
        {!note && !problem ? <Card><Soon lines={3} high={20} /></Card> : null}
        {note ? (
          <Animated.View entering={FadeIn.duration(320)}>
            <Card style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1 }}><T c={C.grey}>{at === "saved" && !me.demo ? "What we store" : who ? `${who} spoke ${languageName(note.spoken)}` : `You spoke ${languageName(note.spoken)}`}</T></View>{me.demo ? null : <Lock shut={at === "saved"} size={40} />}
              </View>
              {/* Only words that will be locked need the room for the locked letters. */}
              {me.demo ? <T raw s={18} w={500} style={{ lineHeight: 26 }}>{note.text}</T> : <Cipher plain={note.text} locked={stored} shut={at === "saved"} lines={3} />}
              {note.en !== note.text ? <T c={C.grey}>In English: {note.en}</T> : null}
            </Card>
          </Animated.View>
        ) : null}
        {/* Everyday news needs no card. */}
        {note?.feeling && (note.feeling.worried || HEARD[note.feeling.mood]) ? (
          <Animated.View entering={FadeIn.duration(320).delay(160)}>
            <Card style={{ flexDirection: "row", gap: 13 }}>
              <Badge icon="heart" tint={note.feeling.worried ? C.deep : "#8B8599"} size={40} />
              <View style={{ flex: 1, gap: 3 }}>
                {note.feeling.worried ? <T s={14} c={C.deep} w={600}>Sarvam Prism noticed this</T> : null}
                <T s={note.feeling.worried ? 17 : 16} w={600}>{!note.feeling.worried ? HEARD[note.feeling.mood]?.[0] : who ? `It sounds like ${who} may need someone` : "It sounds like you may need someone"}</T>
                <T c={C.grey}>{!note.feeling.worried ? HEARD[note.feeling.mood]?.[1] : who ? `The whole family is now asked to call ${who} first.` : me.demo ? "In your own family, everyone would now be asked to call you first." : "Your family sees that on their phones and is asked to call you first. In danger, call 112 now."}</T>
              </View>
            </Card>
          </Animated.View>
        ) : null}
        {at === "saved" ? <T c={C.grey}>{who ? `Everyone hears ${who}'s real voice first, then the same words in their language.` : "Everyone hears your real voice first, then your words in their language."}</T> : null}
      </Spot>}
    </>
  );
  if (wide) return (
    <Page span={full} head={head}>
      <View style={{ minHeight: h - 150, flexDirection: "row", alignItems: "center", gap: 48 }}>
        {tape}
        <View style={{ flex: 1 }}>{words}<View style={{ gap: 10, marginTop: 22, maxWidth: 400 }}>{foot}</View></View>
      </View>
    </Page>
  );
  return <Page head={head} foot={foot}>{tape}{words}</Page>;
}
