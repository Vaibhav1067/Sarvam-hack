import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { View } from "react-native";
import { JOBS, SAMPLE, WEEKLY, type FaceId, type Voice } from "../../lib/family";
import { useSound } from "../../lib/player";
import { useStore } from "../../lib/store";
import { Face } from "../../ui/face";
import { Btn, Card, Cols, Come, Page, Round, T } from "../../ui/kit";
import { C, useScreen } from "../../ui/theme";
import { useOwnWords } from "../../lib/own";

export default function Question() {
  const notes = useStore((s) => s.notes), me = useStore((s) => s.me), sound = useSound(), { wide, full } = useScreen();
  const real = notes.filter((note) => note.prompt === WEEKLY).map((note) => ({ id: note.id, name: note.by === me.id ? "You" : note.name, face: (note.by === me.id ? me.face : note.face ?? "ravi") as FaceId, text: note.spoken === me.lang ? note.text : note.en, voice: { text: note.text, secs: note.secs, src: note.audio, type: note.type } as Voice }));
  const all = [...real, { id: "job-rupa", name: SAMPLE.rupa.name, face: "rupa" as FaceId, text: JOBS.rupa.en, voice: JOBS.rupa as Voice }, { id: "job-kavin", name: SAMPLE.kavin.name, face: "kavin" as FaceId, text: JOBS.kavin.en, voice: JOBS.kavin as Voice }];
  useOwnWords(real.map((one) => one.text).filter((text) => notes.some((note) => note.en === text && note.spoken !== me.lang)));
  const top = <T s={wide ? 32 : 28} w={700} accessibilityRole="header">Question of the week</T>;
  const question = (
      <Come style={{ marginTop: 16 }}>
        <LinearGradient colors={["#D42F6B", "#B01E57"]} start={{ x: 0, y: 0 }} end={{ x: 0.7, y: 1 }} style={{ borderRadius: 26, paddingHorizontal: wide ? 34 : 22, paddingVertical: wide ? 34 : 26, minHeight: wide ? 400 : undefined, justifyContent: "flex-end", boxShadow: "0 12px 24px rgba(138,31,74,0.28)" }}>
          <T s={wide ? 58 : 34} w={700} c="#FFFFFF" style={{ lineHeight: wide ? 62 : 38, letterSpacing: wide ? -1.4 : -0.5 }}>{WEEKLY}</T>
          <T s={16} c="#FFFFFF" style={{ marginTop: 12, marginBottom: 20 }}>Everyone answers the same one. You'll hear things you never knew.</T>
          <Btn tone="light" icon="mic" label="Record your answer" onPress={() => router.push({ pathname: "/record", params: { prompt: WEEKLY } })} />
        </LinearGradient>
      </Come>
  );
  const answers = (
    // Its top edge is the top edge of the question beside it.
    <Card style={{ marginTop: 16, paddingBottom: 4 }}>
      <T s={18} w={600}>{all.length} have answered</T>
      {all.map((one, i) => (
        <Come key={one.id} i={i + 1}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 76, borderBottomWidth: i === all.length - 1 ? 0 : 1, borderColor: C.line }}>
            <Face id={one.face} size={48} />
            <View style={{ flex: 1 }}><T s={16.5} w={600}>{one.name}</T><T c={C.grey} numberOfLines={2}>{one.text}</T></View>
            <Round icon={sound.on === one.id ? "pause" : "play"} label={sound.on === one.id ? "Stop" : `Play the answer from ${one.name}`} size={48} tint={sound.on === one.id ? C.ink : undefined} onPress={() => sound.toggle(one.id, one.voice)} />
          </View>
        </Come>
      ))}
    </Card>
  );
  if (wide) return <Page tab span={full}>{top}<Cols first={question} second={answers} side={440} /></Page>;
  return <Page tab>{top}{question}{answers}</Page>;
}
