import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { ask } from "../lib/ask";
import { JOBS, SAMPLE_ITEMS, type FaceId, type Voice } from "../lib/family";
import { useSound } from "../lib/player";
import { useSay } from "../lib/say";
import { pass, useStore } from "../lib/store";
import { Face } from "./face";
import { Icon } from "./icons";
import { Card, Come, Dots, Press, Problem, Round, Soon, T } from "./kit";
import { SayField } from "./say";
import { C } from "./theme";
import { useAct } from "../tour/spot";
import { useOwnWords } from "../lib/own";

type Moment = { id: string; name: string; face: FaceId; en: string; /** What is shown, when the listener speaks that language too. */ text?: string; voice: Voice };
/** Measured with real questions: what fits scores above this, what nobody ever said stays below. */
const CLOSE = 0.655, NEXT_TO_BEST = 0.03;

/** Finds the moment when somebody in the family said something, by what it means and in any language. */
export function Find() {
  const notes = useStore((s) => s.notes), me = useStore((s) => s.me), sound = useSound();
  const [asked, setAsked] = useState(""), [found, setFound] = useState<Moment[] | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const moments = useMemo<Moment[]>(() => [
    ...notes.map((n) => ({ id: n.id, name: n.letter ? `A letter from ${n.letter}` : n.by === me.id ? "You" : n.name, face: n.face ?? "ravi", en: n.en, text: n.spoken === me.lang ? n.text : n.en, voice: { text: n.text, secs: n.secs, src: n.audio, type: n.type } })),
    ...SAMPLE_ITEMS.map((item) => ({ id: item.id, name: item.name, face: item.face, en: item.en, text: item.spoken === me.lang ? item.own.text : item.en, voice: item.own })),
    { id: "job-rupa", name: "Rupa Mashi", face: "rupa", en: `My first job: ${JOBS.rupa.en}`, voice: JOBS.rupa }, { id: "job-kavin", name: "Kavin", face: "kavin", en: `My first job: ${JOBS.kavin.en}`, voice: JOBS.kavin },
  ], [me.id, me.lang, notes]);
  const look = async (question = asked) => {
    if (!question.trim() || busy) return;
    setBusy(true);
    setProblem(null);
    try {
      const { scores } = await ask.find(await pass(), question.trim(), moments.map((one) => one.en.slice(0, 500))), best = Math.max(...scores);
      const close = moments.map((one, i) => ({ one, score: scores[i]! })).filter(({ score }) => score >= CLOSE && score >= best - NEXT_TO_BEST);
      setFound(close.sort((a, b) => b.score - a.score).slice(0, 3).map(({ one }) => one));
      return true;
    } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); return false; } finally { setBusy(false); }
  };
  useOwnWords((found ?? []).filter((one) => !one.text || one.text === one.en).map((one) => one.en));
  useAct("find", busy ? null : () => { setAsked("अचार किसने बनाया?"); return look("अचार किसने बनाया?"); });
  const say = useSay((text) => { setAsked(text); void look(text); });
  return (
    <Card style={{ gap: 12 }}>
      <View><T s={18} w={600}>Find a moment</T><T c={C.grey}>Ask in any language, and hear it in their voice.</T></View>
      <View>
        <SayField say={say} accessibilityLabel="What are you looking for?" value={asked} onChangeText={setAsked} placeholder="Who made pickle?" maxLength={160} returnKeyType="search" onSubmitEditing={() => void look()} style={{ paddingRight: 52 }} />
        {/* Inside the box, at its right end. The mic beside the box takes 60. */}
        <View style={{ position: "absolute", right: 64, top: 4 }}><Go awake={!!asked.trim()} busy={busy} onPress={() => void look()} /></View>
      </View>
      {busy ? <Soon lines={2} /> : null}
      {problem ?? say.problem ? <Problem>{problem ?? say.problem}</Problem> : null}
      {found && !busy ? (
        <View accessibilityLiveRegion="polite">
          {found.length ? found.map((one, i) => (
            <Come key={one.id} i={i}><View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68 }}>
              <Face id={one.face} size={48} />
              <View style={{ flex: 1 }}><T s={16.5} w={600}>{one.name}</T><T c={C.grey} numberOfLines={3}>{one.text ?? one.en}</T></View>
              <Round icon={sound.on === one.id ? "pause" : "play"} label={sound.on === one.id ? "Stop" : `Play ${one.name}`} size={48} tint={sound.on === one.id ? C.ink : undefined} onPress={() => sound.toggle(one.id, one.voice)} />
            </View></Come>
          )) : <T c={C.grey}>Nobody has said anything like that yet. It would make a good question.</T>}
        </View>
      ) : null}
    </Card>
  );
}

/** The button at the end of the box. It is grey and small until there is something to look for. */
function Go({ awake, busy, onPress }: { awake: boolean; busy: boolean; onPress: () => void }) {
  const k = useSharedValue(awake ? 1 : 0);
  useEffect(() => { k.value = withSpring(awake ? 1 : 0, { stiffness: 380, damping: 24 }); }, [awake, k]);
  const wake = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, k.value)), transform: [{ scale: 0.6 + 0.4 * k.value }] }));
  return (
    <Press still={!awake || busy} radius={21} disabled={!awake || busy} onPress={onPress} accessibilityLabel="Find it">
      <View style={{ width: 42, height: 42, alignItems: "center", justifyContent: "center" }}>
        <Animated.View style={[{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, borderRadius: 21, backgroundColor: C.deep }, wake]} />
        {busy ? <Dots color="#FFFFFF" /> : <Icon name="search" size={20} color={awake ? "#FFFFFF" : C.grey} />}
      </View>
    </Press>
  );
}
