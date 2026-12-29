import { useMemo, useState } from "react";
import { View } from "react-native";
import { ask } from "../lib/ask";
import { JOBS, SAMPLE_ITEMS, type FaceId, type Voice } from "../lib/family";
import { useSound } from "../lib/player";
import { useSay } from "../lib/say";
import { pass, useStore } from "../lib/store";
import { Face } from "./face";
import { Btn, Card, Dots, Problem, Round, T } from "./kit";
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
      <SayField say={say} accessibilityLabel="What are you looking for?" value={asked} onChangeText={setAsked} placeholder="Who made pickle?" maxLength={160} returnKeyType="search" onSubmitEditing={() => void look()} />
      {busy ? <View style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}><Dots /></View> : <Btn small tone="pink" icon="search" label="Find it" disabled={!asked.trim()} onPress={() => void look()} />}
      {problem ?? say.problem ? <Problem>{problem ?? say.problem}</Problem> : null}
      {found && !busy ? (
        <View accessibilityLiveRegion="polite">
          {found.length ? found.map((one) => (
            <View key={one.id} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 68 }}>
              <Face id={one.face} size={44} />
              <View style={{ flex: 1 }}><T s={16.5} w={600}>{one.name}</T><T c={C.grey} numberOfLines={3}>{one.text ?? one.en}</T></View>
              <Round icon={sound.on === one.id ? "pause" : "play"} label={sound.on === one.id ? "Stop" : `Play ${one.name}`} size={46} tint={sound.on === one.id ? C.ink : undefined} onPress={() => sound.toggle(one.id, one.voice)} />
            </View>
          )) : <T c={C.grey}>Nobody has said anything like that yet. It would make a good question.</T>}
        </View>
      ) : null}
    </Card>
  );
}
