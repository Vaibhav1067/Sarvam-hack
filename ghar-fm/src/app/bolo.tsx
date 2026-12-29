import { router } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Platform, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { ask } from "../lib/ask";
import { wholeOf, WEEKLY, type Piece, type Show, type Voice } from "../lib/family";
import { feel } from "../lib/feel";
import { readLink, SAMPLE_GUEST, type Guest } from "../lib/guest";
import { trying } from "../lib/pending";
import { useSound, useTape } from "../lib/player";
import { LONGEST, useNote } from "../lib/recorder";
import { get, homeOf, sendNote, useStore, voicedFor, type As } from "../lib/store";
import { speakTo, tr, useWords } from "../lib/words";
import { Face } from "../ui/face";
import { Icon, type IconName } from "../ui/icons";
import { Btn, Card, Dots, Page, Press, Problem, Round, T } from "../ui/kit";
import { C } from "../ui/theme";
import { Spot } from "../tour/spot";

const fromAddress = () => (Platform.OS === "web" && typeof window !== "undefined" ? readLink(window.location.hash) : null);
const NONE: Piece[] = [];
const inLine = (voices: Voice[]): Piece[] => { let at = 0; return voices.map((voice, i) => ({ ...voice, key: `ask-${i}`, who: null, at: (at += voice.secs) - voice.secs })); };

type Step = "listen" | "speak" | "sending" | "sent";

/**
 * The whole app for someone who will never install one. There is one button, and it always does the next thing:
 * listen to the question, speak, stop. Everything is in their language, and nothing has to be typed.
 */
export default function Bolo() {
  const [{ guest, broken }] = useState<{ guest: Guest; broken: boolean }>(() => {
    const found = trying.now ?? fromAddress(), hash = Platform.OS === "web" && typeof window !== "undefined" ? window.location.hash.length > 1 : false;
    trying.now = null;
    return { guest: found ?? SAMPLE_GUEST, broken: !found && hash };
  });
  const { lang } = guest, inside = useStore((s) => !!s.me.demo);
  useWords();
  const [home, setHome] = useState<{ as: As; show: Show | null; /** Null until it is in their language. */ asked: string | null; weekly: boolean } | null>(null), [question, setQuestion] = useState<Piece[]>(NONE), [show, setShow] = useState<Piece[]>(NONE);
  const [step, setStep] = useState<Step>("listen"), [problem, setProblem] = useState<string | null>(null), [tries, setTries] = useState(0), [loading, setLoading] = useState(false);
  /** They pressed "listen" before the voice was here. It starts as soon as it is. */
  const [early, setEarly] = useState(false);
  const note = useNote(), thanks = useSound();
  const asking = useTape(`ask-${guest.id}`, question, 0, useCallback(() => setStep((now) => (now === "listen" ? "speak" : now)), []));
  const radio = useTape(`whole-${home?.show?.id ?? ""}-${lang}`, show, 0, useCallback(() => {}, []));

  // The app's words follow the person the link is for, and go back when this page is closed.
  useEffect(() => { void speakTo(lang); return () => { void speakTo(get().me.lang); }; }, [lang]);
  useEffect(() => {
    if (broken) return;
    let alive = true;
    void (async () => {
      try {
        await speakTo(lang);
        const { as, asked, show: newest } = await homeOf(guest), name = guest.name, from = asked?.name ?? guest.from;
        const hello = tr(asked ? `Hello ${name}! ${from} asked you something. Listen.` : `Hello ${name}! ${from} wants to know: ${WEEKLY} Press the big button and speak.`);
        const say = async (text: string, by: string, who: "host" | "female" | "male") => { const { audio, secs, text: said } = await ask.speak(as.family, { text, from: by, lang, who }); return { text: said, secs, src: audio, type: "audio/mpeg" } satisfies Voice; };
        if (!alive) return;
        const foreign = !!asked && asked.spoken !== lang;
        // The question can be read, and answered, while its voice is still on the way.
        setHome({ as, show: newest, asked: !asked ? tr(WEEKLY) : foreign ? null : asked.text, weekly: !asked });
        // Without a voice there is still the written question and the button.
        const [first, own] = await Promise.all([say(hello, lang, "host").catch(() => null), foreign ? say(asked.en, "en-IN", asked.gender).catch(() => null) : null]);
        if (!alive) return;
        const voices = [...(first ? [first] : []), ...(asked ? [{ text: asked.text, secs: asked.secs, src: asked.audio, type: asked.type }] : []), ...(own ? [own] : [])];
        setQuestion(inLine(voices));
        if (foreign) setHome({ as, show: newest, asked: own?.text ?? asked.text, weekly: false });
        if (!voices.length) setStep((now) => (now === "listen" ? "speak" : now));
      } catch (error) { if (alive) setProblem(error instanceof Error && !error.message.startsWith("Storage") ? error.message : "We can't reach Ghar FM. Check the internet and try again."); }
    })();
    return () => { alive = false; };
  }, [broken, guest, lang, tries]);

  const { play: askNow } = asking;
  useEffect(() => { if (early && question.length) askNow(0); }, [askNow, early, question]);

  const { take } = note, as = home?.as, weekly = home?.weekly, sent = useRef<typeof take>(null);
  const send = useCallback(async () => {
    if (!take || !as) return;
    setProblem(null);
    setStep("sending");
    try {
      await sendNote({ ...take, prompt: weekly ? WEEKLY : undefined }, () => {}, as);
    } catch (error) { setStep("speak"); setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); return; }
    feel.good();
    setStep("sent");
    try {
      const text = tr(`Thank you, ${guest.name}! Everyone at home will hear your voice.`), { audio, secs } = await ask.speak(as.family, { text, from: lang, lang, who: "host" });
      thanks.toggle("thanks", { text, secs, src: audio, type: "audio/mpeg" });
    } catch { /* The note has arrived, and the page says so. Only the spoken thank you is missing. */ }
  }, [as, guest.name, lang, take, thanks, weekly]);
  // Stopping is sending. One thing less to find.
  useEffect(() => { if (take && sent.current !== take) { sent.current = take; void send(); } }, [send, take]);

  const on = note.state === "on";
  const speak = () => { setEarly(false); asking.pause(); radio.pause(); thanks.stop(); setProblem(null); setStep("speak"); void note.start(); };
  const press = () => {
    feel.tap();
    if (on) void note.stop();
    else if (step === "listen" && !asking.playing) { radio.pause(); if (question.length) asking.play(0); else setEarly(true); }
    else speak();
  };
  const tune = async () => {
    if (!home?.show) return;
    if (radio.playing) return radio.pause();
    setEarly(false);
    asking.pause();
    thanks.stop();
    if (show.length) return radio.play(radio.pos >= radio.total - 0.1 ? 0 : undefined);
    setLoading(true);
    setProblem(null);
    try { setShow(wholeOf(home.show, await voicedFor(home.show, lang, home.as), lang)); } catch (error) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); } finally { setLoading(false); }
  };
  // The show starts once its sounds are there.
  const { play } = radio;
  useEffect(() => { if (show.length) play(0); }, [play, show]);

  const big: { icon: IconName; color: string; label: string; about: string } = on
    ? { icon: "stop", color: C.red, label: "Press when you are done", about: `${Math.max(0, Math.ceil(LONGEST - note.secs))} seconds left` }
    : step === "listen" && !asking.playing ? { icon: "speaker", color: C.ink, label: "Press and listen", about: "Your family has a question" }
      : { icon: "mic", color: C.deep, label: step === "sent" ? "Say something more" : "Press and speak", about: "Speak any language, as you would at home." };
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: 1 + note.level.value * 0.22 }], opacity: 0.25 + note.level.value * 0.5 }));
  const shownQuestion = useMemo(() => home?.asked ?? "", [home]);
  const from = tr(guest.from);
  if (broken) return <Page><View style={{ paddingTop: 60, gap: 18 }}><T s={28} w={700}>This link is not complete</T><T s={17} c={C.grey}>Ask your family to send it once more.</T><Btn label="Open Ghar FM" onPress={() => router.replace("/")} /></View></Page>;
  return (
    <Page>
      <Spot id="bolo" style={{ alignItems: "center", gap: 14, paddingTop: 10 }}>
        <T s={30} w={700} style={{ textAlign: "center", lineHeight: 40 }} accessibilityRole="header">{`Hello ${guest.name}!`}</T>
        {step === "sent" ? (
          <Card style={{ alignSelf: "stretch", alignItems: "center", gap: 10, paddingVertical: 24 }}>
            <View style={{ width: 62, height: 62, borderRadius: 31, backgroundColor: C.call, alignItems: "center", justifyContent: "center" }}><Icon name="check" size={34} color="#FFFFFF" /></View>
            <T s={23} w={700} style={{ textAlign: "center", lineHeight: 32 }}>Your voice is on its way home</T>
            <T s={17} c={C.grey} style={{ textAlign: "center" }}>{home?.as.family ? "You will hear it in the next show." : "This is a demo, so nothing was stored."}</T>
          </Card>
        ) : (
          <Card style={{ alignSelf: "stretch", flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 20 }}>
            <Face id={guest.fromFace} size={58} />
            <View style={{ flex: 1 }}><T s={16} c={C.grey}>{`${from} asks`}</T>{shownQuestion ? <T raw s={22} w={600} style={{ lineHeight: 31 }}>{shownQuestion}</T> : problem ? null : <View style={{ marginTop: 10 }}><Dots /></View>}</View>
            {step === "speak" && !on && question.length ? <Round icon={asking.playing ? "pause" : "speaker"} label="Listen again" size={50} onPress={() => { if (asking.playing) asking.pause(); else { radio.pause(); asking.play(0); } }} /> : null}
          </Card>
        )}
        {problem || note.problem ? <View style={{ alignSelf: "stretch", gap: 12 }}><Problem>{(problem ?? note.problem)!}</Problem>{home ? (problem && take && step === "speak" ? <Btn label="Send it again" onPress={() => void send()} /> : null) : <Btn label="Try again" onPress={() => { setProblem(null); setTries(tries + 1); }} />}</View> : null}
        {home && step !== "sending" ? (
          <View style={{ alignItems: "center", gap: 14, marginTop: 14 }}>
            <View style={{ width: 196, height: 196, alignItems: "center", justifyContent: "center" }}>
              <Animated.View style={[{ position: "absolute", width: 176, height: 176, borderRadius: 88, backgroundColor: "#FF9DBE" }, ring]} />
              <Press radius={82} onPress={press} accessibilityLabel={big.label}><View style={{ width: 164, height: 164, borderRadius: 82, alignItems: "center", justifyContent: "center", backgroundColor: big.color, boxShadow: "inset 0 3px 2px rgba(255,255,255,0.35), 0 14px 28px rgba(138,31,74,0.35)" }}><Icon name={big.icon} size={78} color="#FFFFFF" /></View></Press>
            </View>
            <T s={25} w={700} style={{ textAlign: "center", lineHeight: 34 }}>{big.label}</T>
            {early && !question.length ? <Dots /> : <T s={17} c={C.grey} style={{ textAlign: "center" }}>{big.about}</T>}
          </View>
        ) : step === "sending" ? <View style={{ alignItems: "center", gap: 16, paddingVertical: 60 }}><Dots /><T s={21} w={600}>Sending your voice</T></View> : null}
        {home?.show && !on && step !== "sending" ? (
          <Press radius={26} onPress={() => void tune()} accessibilityLabel={radio.playing ? "Pause" : "Listen to the family's show"} style={{ alignSelf: "stretch", marginTop: 16 }}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 18 }}>
              <View style={{ width: 58, height: 58, borderRadius: 29, alignItems: "center", justifyContent: "center", backgroundColor: C.ink }}><Icon name={radio.playing ? "pause" : "play"} size={26} color="#FFFFFF" /></View>
              <View style={{ flex: 1 }}><T s={19} w={600}>Listen to the family's show</T>{loading ? <View style={{ marginTop: 8 }}><Dots /></View> : <T raw={radio.playing} s={16} c={C.grey} numberOfLines={radio.playing ? 3 : 2}>{radio.playing ? radio.piece?.text : "Everyone's voice, in your language"}</T>}</View>
            </Card>
          </Press>
        ) : null}
        {step === "sent" && !home?.as.family ? <Btn tone="light" label={inside ? "See it in the app" : "Open Ghar FM"} style={{ alignSelf: "stretch" }} onPress={() => router.replace(inside ? "/home" : "/")} /> : null}
      </Spot>
    </Page>
  );
}
