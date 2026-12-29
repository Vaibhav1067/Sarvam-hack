import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { ask, type Spoken } from "../lib/ask";
import { COACH, SAMPLE, type FaceId } from "../lib/family";
import { LANG_CODES, languageOf, LANGS, type Lang } from "../lib/languages";
import { useSound } from "../lib/player";
import { useSay } from "../lib/say";
import { pass, useStore } from "../lib/store";
import { Face } from "../ui/face";
import { LOOK } from "../ui/glass";
import { Btn, Card, Come, Head, Page, Problem, Round, Soon, T, Way } from "../ui/kit";
import { SayField } from "../ui/say";
import { C, useScreen } from "../ui/theme";
import { Spot, useAct } from "../tour/spot";
import { tr } from "../lib/words";

export default function Call() {
  const { name = "Dadi", face = "dadi", reason = "", question = "", asked, sample, phone } = useLocalSearchParams<Record<string, string>>();
  const me = useStore((s) => s.me), { wide, full, h } = useScreen(), relatives = useStore((s) => s.relatives), notes = useStore((s) => s.notes), sound = useSound();
  const spoken = notes.find((n) => n.name === name)?.spoken, known = Object.values(SAMPLE).find((p) => p.name === name)?.lang;
  const [lang, setLang] = useState<Lang>((LANG_CODES.includes(spoken as Lang) ? (spoken as Lang) : known) ?? "hi-IN");
  const [typed, setTyped] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const first = name === "Dadi" && !!asked;
  const [line, setLine] = useState<(Spoken & { en: string; id: string }) | null>(first ? { text: COACH.text, sounds: "Haan Dadi, maine achhe se khaya.", audio: "", secs: COACH.secs, en: "Yes Dadi, I ate well.", id: "coach" } : null);
  const number = phone || relatives.find((r) => r.name.toLowerCase() === name.toLowerCase())?.phone;

  const beat = useSharedValue(0);
  useEffect(() => { beat.value = withRepeat(withTiming(1, { duration: 2400 }), -1); }, [beat]);
  const coach = async (said = typed, heard: string | null = null) => {
    const text = said.trim() || question || "Is all well at home? I was thinking of you.", to = lang;
    setBusy(true);
    setProblem(null);
    try {
      const said = await ask.speak(await pass(), { text, from: heard ?? languageOf(text, me.lang), lang: to, who: me.gender, gender: me.gender, spell: true });
      const next = { ...said, en: text, id: `coach-${Date.now()}` };
      setLine(next);
      sound.toggle(next.id, { text: said.text, secs: said.secs, src: said.audio });
      return true;
    } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); return false; } finally { setBusy(false); }
  };
  useAct("coach", busy ? null : () => coach());
  const say = useSay((text, heard) => { setTyped(text); void coach(text, heard); });
  const dial = () => {
    if (number) void Linking.openURL(`tel:${number}`).catch(() => setProblem("This device cannot make phone calls. Open Ghar FM on your phone."));
    router.replace({ pathname: "/talked", params: { name, face } });
  };
  // On WhatsApp with the first sentence already typed. Without a number, WhatsApp asks who it is for.
  const write = () => {
    const digits = (number ?? "").replace(/\D/g, "").replace(/^0+/, ""), to = digits.length === 10 ? `91${digits}` : digits;
    void Linking.openURL(`https://wa.me/${to}?text=${encodeURIComponent(line?.text ?? tr(question || "Is all well at home? I was thinking of you."))}`).catch(() => setProblem("We could not open WhatsApp."));
  };
  const turn = () => { const next = LANG_CODES[(LANG_CODES.indexOf(lang) + 1) % LANG_CODES.length]!; setLang(next); setLine(null); };
  const head = <Head title={`Call ${name}`} />;
  const foot = (
    <>
        {number || sample || known ? <Btn tone="call" icon="call" label={number ? `Call ${name}` : "Try a sample call"} onPress={dial} /> : null}
        {number || sample || known ? <Btn tone="light" icon="send" label="Say it on WhatsApp" onPress={write} /> : <Btn label={`Add ${name}'s number`} onPress={() => router.push("/invite")} />}
      </>
  );
  const person = (
      <View style={{ alignItems: "center", marginTop: 24 }}>
        <View style={{ alignItems: "center", justifyContent: "center" }}>{[0, 0.33, 0.66].map((at) => <Ring key={at} at={at} beat={beat} />)}<Face id={face as FaceId} size={124} free={!!asked || reason.startsWith("Free")} ring={4} /></View>
        <T s={28} w={700} style={{ marginTop: 24 }}>{name}</T>
        {reason ? <T s={17} c={C.grey} style={{ textAlign: "center" }}>{reason}</T> : null}
        <T s={14} c={C.grey} style={{ textAlign: "center", marginTop: 4, maxWidth: 320 }}>{number ? (Platform.OS === "web" ? "This opens your computer's calling app, if it has one." : "This opens your phone.") : sample || known ? `${name} is a sample, so nobody is really called.` : `Add ${name}'s number under Family, Invite.`}</T>
      </View>
  );
  const words = (
    <>
      <Come i={1} style={{ marginTop: 20 }}>
        <Spot id="coach"><Card>
          <T c={C.grey}>{asked ? `${name} asked you` : "Start with this"}</T>
          <T s={21} w={600} style={{ marginTop: 4, lineHeight: 27 }}>“{tr(question || "How was your day?")}”</T>
          <View style={{ height: 1, backgroundColor: "rgba(26,22,38,0.12)", marginVertical: 16 }} />
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <T c={C.grey} style={{ flex: 1 }}>Say it in {LANGS[lang].name}</T>
            <Btn small tone="pink" icon="flip" label={LANGS[lang].own} accessibilityLabel="Choose another language" disabled={busy} onPress={turn} />
          </View>
          {busy ? <View style={{ marginTop: 12 }}><Soon lines={2} high={24} /></View> : line ? (
            <Animated.View key={line.id} entering={LOOK === "native" ? undefined : FadeIn.duration(260)} style={{ flexDirection: "row", alignItems: "center", gap: 12, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <T raw s={21} w={600} style={{ lineHeight: 30 }}>{line.text}</T>
                {lang !== me.lang && line.sounds && line.sounds !== line.text ? <T s={16} c={C.grey}>{line.sounds}</T> : null}
                {lang !== me.lang && line.en !== line.text ? <T s={16} c={C.grey}>{line.en}</T> : null}
              </View>
              <Round icon={sound.on === line.id ? "pause" : "speaker"} label={sound.on === line.id ? "Stop" : "Hear how it sounds"} size={48} tint={sound.on === line.id ? C.deep : C.ink} onPress={() => sound.toggle(line.id, line.id === "coach" ? COACH : { text: line.text, secs: line.secs, src: line.audio })} />
            </Animated.View>
          ) : null}
          <Animated.View layout={LOOK === "native" ? undefined : LinearTransition.duration(220)} style={{ marginTop: 12, gap: 12 }}><SayField say={say} accessibilityLabel="What do you want to say?" value={typed} onChangeText={setTyped} placeholder="Your own words" maxLength={160} returnKeyType="go" onSubmitEditing={() => void coach()} />
            <Btn small tone="pink" icon="speaker" busy={busy} label={`Teach me to say it in ${LANGS[lang].name}`} onPress={() => void coach()} />
          </Animated.View>
        </Card></Spot>
      </Come>
      {problem ?? say.problem ? <View style={{ marginTop: 12 }}><Problem>{problem ?? say.problem}</Problem></View> : null}
      <Come i={2} style={{ marginTop: 12 }}><Way icon="calendar" title="Plan a call" about="Cowork finds the time" onPress={() => router.push({ pathname: "/cowork", params: { name, question, lang } })} /></Come>
    </>
  );
  if (wide) return (
    <Page span={full} head={head}>
      <View style={{ minHeight: h - 150, flexDirection: "row", alignItems: "center", gap: 56 }}>
        <View style={{ flex: 1, alignItems: "center" }}>{person}<View style={{ gap: 10, marginTop: 30, width: "100%", maxWidth: 360 }}>{foot}</View></View>
        <View style={{ width: Math.min(520, full * 0.52) }}>{words}</View>
      </View>
    </Page>
  );
  return <Page head={head} foot={foot}>{person}{words}</Page>;
}
/** Rings that leave the picture, like a phone that is ringing. */
function Ring({ at, beat }: { at: number; beat: { value: number } }) {
  const style = useAnimatedStyle(() => { const k = (beat.value + at) % 1; return { opacity: 0.5 * (1 - k), transform: [{ scale: 0.98 + k * 0.36 }] }; });
  return <Animated.View style={[{ position: "absolute", width: 124, height: 124, borderRadius: 62, borderWidth: 2, borderColor: C.pink }, style]} />;
}
