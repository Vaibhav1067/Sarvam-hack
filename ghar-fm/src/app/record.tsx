import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { toBase64 } from "../lib/bytes";
import { DADI_FELL, pending, sampleNote } from "../lib/pending";
import { Spot, useAct } from "../tour/spot";
import { useSound } from "../lib/player";
import { LONGEST, useNote } from "../lib/recorder";
import { nextNumber, useStore } from "../lib/store";
import { canTalk } from "../lib/talk";
import { Deck } from "../tape/deck";
import type { KeyDef } from "../tape/key";
import { useReels, useRun } from "../tape/reels";
import { HEAD, useStand } from "../tape/stand";
import { Strip } from "../tape/strip";
import { Icon, type IconName } from "../ui/icons";
import { Chips, goBack, Head, Page, Problem, Swap, T, Way } from "../ui/kit";
import { Mic } from "../ui/mic";
import { C } from "../ui/theme";
import { tr } from "../lib/words";

/** One line of small print, with its picture at the edge where the cards above it begin. */
const Small = ({ icon, children }: { icon: IconName; children: string }) => <View style={{ flexDirection: "row", gap: 10 }}><View style={{ height: 20, justifyContent: "center" }}><Icon name={icon} size={17} color={C.deep} /></View><T s={14} c={C.grey} style={{ flex: 1, lineHeight: 20 }}>{children}</T></View>;

export default function Record() {
  const { prompt } = useLocalSearchParams<{ prompt?: string }>(), { u, deck, top, skin, wide, full, w } = useStand(), me = useStore((s) => s.me), no = useStore(nextNumber);
  const notes = useStore((s) => s.notes), relatives = useStore((s) => s.relatives), presence = useStore((s) => s.presence);
  const note = useNote(), reels = useReels(0), sound = useSound(), [ask, setAsk] = useState<string | null>(null), id = useRef(0);
  useRun(reels);
  const hearing = sound.on !== null;
  useEffect(() => { reels.speed.value = note.state === "on" || hearing ? 1 : 0; }, [hearing, note.state, reels]);
  useEffect(() => { reels.aim.value = note.secs / 400; }, [note.secs, reels]);

  const names = [...new Set([...notes.filter((n) => n.by !== me.id).map((n) => n.name), ...presence.filter((p) => p.by !== me.id).map((p) => p.name), ...relatives.map((r) => r.name)])];
  const people = (names.length ? names : ["Dadi", "Kavin", "Rupa Mashi", "Ravi Chacha"]).slice(0, 6);
  const act = {
    rec: () => { sound.stop(); setAsk(null); id.current++; if (note.state === "on") void note.stop(); else void note.start(); },
    stop: () => void note.stop(),
    hear: () => { if (note.take) sound.toggle(`take-${id.current}`, { text: "", secs: note.take.secs, src: toBase64(note.take.bytes), type: note.take.type }); },
    send: () => { if (!note.take) return; sound.stop(); pending.now = { ...note.take, ask: ask ?? undefined, prompt }; router.replace("/sent"); },
  };
  const live = useRef(act);
  useEffect(() => { live.current = act; });
  const { state } = note;
  // The other ways to take part step back while somebody speaks. They keep their place, so nothing jumps.
  const aside = useSharedValue(0);
  useEffect(() => { aside.value = withTiming(state === "on" ? 1 : 0, { duration: 260 }); }, [aside, state]);
  const back = useAnimatedStyle(() => ({ opacity: 1 - 0.75 * aside.value }));
  const keys = useMemo<KeyDef[]>(() => [
    { id: "rec", icon: "dot", label: state === "done" ? "Again" : "Record", tone: "red", down: state === "on", onPress: () => live.current.rec() },
    { id: "stop", icon: "stop", label: "Stop", off: state !== "on", onPress: () => live.current.stop() },
    { id: "hear", icon: hearing ? "pause" : "play", label: "Listen", off: state !== "done", onPress: () => live.current.hear() },
    { id: "send", icon: "check", label: "Send", tone: "call", off: state !== "done", onPress: () => live.current.send() },
  ], [hearing, state]);
  const label = useMemo(() => ({ lines: [`${me.name}'s track`, ask ? `and one for ${ask}` : ""] as [string, string], show: `Ghar FM, show ${no}`, date: "This week" }), [ask, me.name, no]);
  // For the tour, and for whoever has no microphone: a note that Dadi sent. It is played first, then it goes the usual way.
  useAct("sample", me.demo && state !== "on" ? async () => {
    const dadi = await sampleNote();
    await sound.whole("dadi-fell", DADI_FELL);
    pending.now = dadi;
    router.replace("/sent");
  } : null);
  const head = <View style={{ height: HEAD }}><Head title={prompt ? "Your answer" : "Your voice note"} onBack={() => { void note.stop(); goBack(); }} /></View>;
  const player = <Spot id="recorder"><Deck skin={skin} flights={false} u={u} label={label} side="A" reels={reels} keys={keys} strip={<Strip skin={skin} on={state === "on"} count={note.secs} no={no} title={label.lines.map(tr).join(" ").trim()} u={u} />} /></Spot>;
  const talk = (
    <>
      <Swap glass id={state === "done" ? "done" : "take"} style={{ marginTop: wide ? 0 : 24 }}>
        {state === "done" ? (
          <View style={{ gap: 12 }}>
            <View><T s={21} w={600}>Got {Math.max(1, Math.round(note.secs))} seconds. Ask someone something?</T><T c={C.grey} style={{ marginTop: 6 }}>If you asked a question in your note, say who it is for. It gives them a reason to call.</T></View>
            <Chips options={people.map((value) => ({ value, label: value }))} on={ask ? [ask] : []} onPick={(name) => setAsk(ask === name ? null : name)} />
          </View>
        ) : (
          <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
            <View style={{ flex: 1 }}>
              <T s={21} w={600}>{prompt || "What did you cook today?"}</T>
              <T c={C.grey} style={{ marginTop: 6 }}>Speak any language, as you would at home.</T>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 }}><Icon name="clock" size={18} color={state === "on" ? C.deep : C.ink} /><T s={16} w={600} c={state === "on" ? C.deep : C.ink} style={{ flex: 1, fontVariant: ["tabular-nums"] }}>{state === "on" ? `${Math.max(0, Math.ceil(LONGEST - note.secs))} seconds left` : `Up to ${LONGEST} seconds`}</T></View>
            </View>
            <Mic level={note.level} on={state === "on"} onPress={() => live.current.rec()} />
          </View>
        )}
      </Swap>
      {note.problem ? <View style={{ marginTop: 16 }}><Problem>{note.problem}</Problem></View> : null}
      <Animated.View pointerEvents={state === "on" ? "none" : "auto"} aria-hidden={state === "on"} style={[{ marginTop: 24, gap: 12 }, back]}>
        {canTalk && state !== "done" ? <Way icon="call" tint={C.call} title="Not sure what to say?" about="Talk to the host. It asks, you answer" onPress={() => router.replace({ pathname: "/talk", params: prompt ? { prompt } : {} })} /> : null}
        {state !== "done" && !prompt ? <Way icon="photo" title="Have an old letter?" about="Take a photo, and hear it on the show" onPress={() => router.push("/letter")} /> : null}
        <View style={{ gap: 8, marginTop: 4 }}>
          {me.demo && state !== "done" && !prompt ? <Small icon="heart">Try this too: “Don't worry, I just fell in the bathroom.” Sarvam Prism notices, and the family is asked to call you first.</Small> : null}
          <Small icon="lock">{me.demo ? "The demo is live, and stores nothing you say." : "Saved locked. Only your family can open it."}</Small>
        </View>
      </Animated.View>
    </>
  );
  if (wide) return <Page span={full} head={head}><View style={{ flexDirection: "row", gap: 44, marginTop: Math.min(30, Math.max(0, deck - top - HEAD - 14)) }}><View style={{ width: w - 40 }}>{player}</View><View style={{ flex: 1, minHeight: 372 * u, justifyContent: "center" }}>{talk}</View></View></Page>;
  return (
    <Page head={head}>
      <View style={{ marginTop: Math.min(24, deck - top - HEAD), alignItems: "center" }}>{player}</View>
      {talk}
    </Page>
  );
}
