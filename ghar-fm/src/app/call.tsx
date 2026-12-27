import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { ask, type Spoken } from "../lib/ask";
import { COACH, SAMPLE, type FaceId } from "../lib/family";
import { LANG_CODES, languageOf, LANGS, type Lang } from "../lib/languages";
import { useSound } from "../lib/player";
import { useSay } from "../lib/say";
import { pass, useStore } from "../lib/store";
import { Face } from "../ui/face";
import { LOOK } from "../ui/glass";
import { Btn, Card, Come, Dots, Head, Page, Pill, Press, Problem, Round, T } from "../ui/kit";
import { SayField } from "../ui/say";
import { C } from "../ui/theme";
import { tr } from "../lib/words";

export default function Call() {
  const { name = "Dadi", face = "dadi", reason = "", question = "", asked, sample, phone } = useLocalSearchParams<Record<string, string>>();
  const me = useStore((s) => s.me), relatives = useStore((s) => s.relatives), notes = useStore((s) => s.notes), sound = useSound();
  const spoken = notes.find((n) => n.name === name)?.spoken, known = Object.values(SAMPLE).find((p) => p.name === name)?.lang;
  const [lang, setLang] = useState<Lang>((LANG_CODES.includes(spoken as Lang) ? (spoken as Lang) : known) ?? "hi-IN");
  const [typed, setTyped] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const first = name === "Dadi" && !!asked;
  const [line, setLine] = useState<(Spoken & { en: string; id: string }) | null>(first ? { text: COACH.text, sounds: "Haan Dadi, maine achhe se khaya.", audio: "", secs: COACH.secs, en: "Yes Dadi, I ate well.", id: "coach" } : null);
  const number = phone || relatives.find((r) => r.name.toLowerCase() === name.toLowerCase())?.phone;

  const beat = useSharedValue(0);
  useEffect(() => { beat.value = withRepeat(withTiming(1, { duration: 2400 }), -1); }, [beat]);
  const coach = async (said = typed, heard: string | null = null) => {
    const text = said.trim() || question || "How are you? I was thinking of you.", to = lang;
    setBusy(true);
    setProblem(null);
    try {
      const said = await ask.speak(await pass(), { text, from: heard ?? languageOf(text, me.lang), lang: to, who: me.gender, gender: me.gender, spell: true });
      const next = { ...said, en: text, id: `coach-${Date.now()}` };
      setLine(next);
      sound.toggle(next.id, { text: said.text, secs: said.secs, src: said.audio });
    } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); } finally { setBusy(false); }
  };
  const say = useSay((text, heard) => { setTyped(text); void coach(text, heard); });
  const dial = () => {
    if (number) void Linking.openURL(`tel:${number}`).catch(() => setProblem("This device cannot make phone calls. Open Ghar FM on your phone."));
    router.replace({ pathname: "/talked", params: { name, face } });
  };
  // On WhatsApp with the first sentence already typed. Without a number, WhatsApp asks who it is for.
  const write = () => {
    const digits = (number ?? "").replace(/\D/g, "").replace(/^0+/, ""), to = digits.length === 10 ? `91${digits}` : digits;
    void Linking.openURL(`https://wa.me/${to}?text=${encodeURIComponent(line?.text ?? tr(question || "How are you? I was thinking of you."))}`).catch(() => setProblem("We could not open WhatsApp."));
  };
  const turn = () => { const next = LANG_CODES[(LANG_CODES.indexOf(lang) + 1) % LANG_CODES.length]!; setLang(next); setLine(null); };
  return (
    <Page head={<Head title={`Call ${name}`} />} foot={
      <>
        <T c={C.grey} style={{ textAlign: "center" }}>{number ? (Platform.OS === "web" ? "This opens your computer's calling app, if it has one." : "This opens your phone.") : sample || known ? `${name} is a sample, so nobody is really called.` : `Add ${name}'s number under Family, Invite.`}</T>
        {number || sample || known ? <Btn tone="call" icon="call" label={number ? `Call ${name}` : "Try a sample call"} onPress={dial} /> : null}
        {number || sample || known ? <Btn tone="light" icon="send" label="Say it on WhatsApp" onPress={write} /> : <Btn label={`Add ${name}'s number`} onPress={() => router.push("/invite")} />}
      </>
    }>
      <View style={{ alignItems: "center", marginTop: 14 }}>
        <View style={{ alignItems: "center", justifyContent: "center" }}>{[0, 0.33, 0.66].map((at) => <Ring key={at} at={at} beat={beat} />)}<Face id={face as FaceId} size={124} free={!!asked || reason.startsWith("Free")} ring={4} /></View>
        <T s={28} w={700} style={{ marginTop: 14 }}>{name}</T>
        <T s={17} c={C.grey} style={{ textAlign: "center" }}>{reason}</T>
      </View>
      <Come i={1} style={{ marginTop: 20 }}>
        <Card>
          <T c={C.grey}>{asked ? `${name} asked you` : "Start with this"}</T>
          <T s={21} w={600} style={{ marginTop: 2, lineHeight: 27 }}>“{tr(question || "How was your day?")}”</T>
          <View style={{ height: 1, backgroundColor: "rgba(26,22,38,0.12)", marginVertical: 16 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <T c={C.grey} style={{ flex: 1 }}>Say it in {LANGS[lang].name}</T>
            <Press onPress={turn} accessibilityLabel="Choose another language"><Pill label={LANGS[lang].own} high={36} /></Press>
          </View>
          {line ? (
            <Animated.View key={line.id} entering={LOOK === "native" ? undefined : FadeIn.duration(260)} style={{ flexDirection: "row", gap: 12, marginTop: 8 }}>
              <View style={{ flex: 1 }}>
                <T raw s={21} w={600} style={{ lineHeight: 30 }}>{line.text}</T>
                {lang !== me.lang && line.sounds && line.sounds !== line.text ? <T s={16} c={C.grey}>{line.sounds}</T> : null}
                {lang !== me.lang && line.en !== line.text ? <T s={16} c={C.grey}>{line.en}</T> : null}
              </View>
              <Round icon={sound.on === line.id ? "pause" : "speaker"} label={sound.on === line.id ? "Stop" : "Hear how it sounds"} size={48} tint={sound.on === line.id ? C.deep : C.ink} onPress={() => sound.toggle(line.id, line.id === "coach" ? COACH : { text: line.text, secs: line.secs, src: line.audio })} />
            </Animated.View>
          ) : null}
          <View style={{ marginTop: 14 }}><SayField say={say} accessibilityLabel="What do you want to say?" value={typed} onChangeText={setTyped} placeholder="Type or say it, any language" maxLength={160} returnKeyType="go" onSubmitEditing={() => void coach()} /></View>
          <View style={{ marginTop: 10, minHeight: 44, justifyContent: "center" }}>{busy ? <View style={{ alignItems: "center" }}><Dots /></View> : <Btn small tone="pink" icon="speaker" label={`Teach me to say it in ${LANGS[lang].name}`} onPress={() => void coach()} />}</View>
        </Card>
      </Come>
      {problem ?? say.problem ? <View style={{ marginTop: 12 }}><Problem>{problem ?? say.problem}</Problem></View> : null}
      <Come i={2} style={{ marginTop: 12 }}><Btn small tone="light" label="Can't call now? Plan it with Cowork" onPress={() => router.push({ pathname: "/cowork", params: { name, question, lang } })} /></Come>
    </Page>
  );
}
/** Rings that leave the picture, like a phone that is ringing. */
function Ring({ at, beat }: { at: number; beat: { value: number } }) {
  const style = useAnimatedStyle(() => { const k = (beat.value + at) % 1; return { opacity: 0.5 * (1 - k), transform: [{ scale: 0.95 + k * 0.65 }] }; });
  return <Animated.View style={[{ position: "absolute", width: 124, height: 124, borderRadius: 62, borderWidth: 2, borderColor: C.pink }, style]} />;
}
