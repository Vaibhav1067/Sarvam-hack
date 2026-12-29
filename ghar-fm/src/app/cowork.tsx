import { SITE } from "../lib/site";
import * as Clipboard from "expo-clipboard";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { Linking, View } from "react-native";
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { ask, type Plan } from "../lib/ask";
import { feel } from "../lib/feel";
import { LANGS, type Lang } from "../lib/languages";
import { ensureFamily, pass, setMe, useStore } from "../lib/store";
import { Icon } from "../ui/icons";
import { Btn, Card, Come, Head, Page, Press, Problem, Soon, Swap, T } from "../ui/kit";
import { C } from "../ui/theme";
import { Spot, useAct } from "../tour/spot";
import { tr } from "../lib/words";

const ADDRESS = `${SITE}/api/cowork`, COWORK = "https://indus.sarvam.ai/indus";
type What = "address" | "key" | "words";

/** Connects Sarvam Cowork to Ghar FM, so that a call home gets a place in the calendar. */
export default function Cowork() {
  const { name, question, lang } = useLocalSearchParams<{ name?: string; question?: string; lang?: Lang }>(), me = useStore((s) => s.me), family = useStore((s) => s.family?.id);
  const [key, setKey] = useState<string | null>(null), [copied, setCopied] = useState<What | null>(null), [problem, setProblem] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  // Whoever has taken their key to Cowork before only needs the words. Decided once, so that nothing moves while they copy.
  const [known] = useState(() => !!family && me.cowork === family), [setup, setSetup] = useState(false);
  useEffect(() => {
    let alive = true;
    ensureFamily().then(ask.coworkKey).then((got) => { if (alive) setKey(got.key); }, (error: Error) => { if (alive) setProblem(error.message); });
    return () => { alive = false; };
  }, [tries]);
  const [plan, setPlan] = useState<Plan | null>(null), [asked, setAsked] = useState(false), [missed, setMissed] = useState<string | null>(null);
  const attempt = async () => {
    setAsked(true);
    setMissed(null);
    try { setPlan(await ask.coworkTry(await pass(), { name: name ?? "Dadi", language: lang && LANGS[lang] ? lang : "hi-IN", speaker_gender: me.gender })); feel.good(); return true; } catch (error) { setMissed(error instanceof Error ? error.message : "That did not work. Please try again."); return false; } finally { setAsked(false); }
  };
  useAct("cowork", asked ? null : attempt);
  const copy = async (what: What, value: string) => {
    try {
      await Clipboard.setStringAsync(value);
      feel.good();
      setCopied(what);
      if (what === "key") setMe({ cowork: family });
    } catch { setProblem("That was not copied. Please try again."); }
  };
  const speaks = lang && LANGS[lang] ? `They speak ${LANGS[lang].name}.` : "", asking = question ? `I want to ask: “${question}”` : "";
  const words = name
    ? [`Use Ghar FM to plan a call to ${name}.`, speaks, asking, "Find 15 free minutes in my calendar this week, show me the time, and add the call once I say yes."].filter(Boolean).map(tr).join(" ")
    : tr("Every Sunday morning, ask me who in my family I want to call this week. Use Ghar FM to plan the call, find 15 free minutes in my calendar, and add it once I say yes.");

  const askIt = (
    <Swap key="ask" id="ask">
      <Card style={{ gap: 12 }}>
        <T s={18} w={600}>{name ? `Ask it to plan your call to ${name}` : "Ask it for a call every week"}</T>
        <T raw selectable style={{ lineHeight: 22 }}>{words}</T>
        <Btn small tone="pink" label={copied === "words" ? "Copied" : "Copy these words"} icon={copied === "words" ? "check" : "copy"} onPress={() => void copy("words", words)} />
      </Card>
    </Swap>
  );
  const connect = (
    // The steps are needed once in a lifetime, so they stay folded until somebody asks for them.
    <Swap key="connect" id="connect">
      <Card style={{ padding: 0 }}>
        <Press radius={26} onPress={() => setSetup(!setup)} accessibilityLabel="Connect it once" accessibilityState={{ expanded: setup }} aria-expanded={setup}>
          <View style={{ minHeight: 72, padding: 17, flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}><T s={18} w={600}>Connect it once</T>{setup ? null : <T c={C.grey}>Show the address, the key and the steps</T>}</View>
            <Turn on={setup} />
          </View>
        </Press>
        {setup ? <Animated.View entering={FadeIn.duration(220)} style={{ gap: 16, paddingHorizontal: 17, paddingBottom: 17 }}>
          <Step no={1}><T style={{ lineHeight: 22 }}>In Cowork, open Connectors and choose Add Custom MCP.</T></Step>
          <Step no={2}>
            <T style={{ lineHeight: 22 }}>Paste this address.</T>
            <CopyRow value={ADDRESS.replace("https://", "")} label="Copy address" done={copied === "address"} onPress={() => void copy("address", ADDRESS)} />
          </Step>
          <Step no={3}>
            <T style={{ lineHeight: 22 }}>Choose “API key, one shared key for everyone” and paste your key.</T>
            {me.demo ? <><T c={C.grey}>Sign up to get a key for your own family.</T><Btn small label="Sign up" onPress={() => router.push("/join")} style={{ alignSelf: "flex-start" }} /></>
              : <CopyRow value={key ? `${key.slice(0, 11)}${"•".repeat(8)}` : problem ? "Not ready" : "Getting your key"} label="Copy key" done={copied === "key"} disabled={!key} onPress={() => { if (key) void copy("key", key); }} />}
          </Step>
          <Step no={4}><T style={{ lineHeight: 22 }}>Connect your calendar there too.</T></Step>
          <View style={{ flexDirection: "row", gap: 9, alignItems: "center" }}><Icon name="lock" size={18} color={C.deep} /><T s={14} c={C.grey} style={{ flexShrink: 1 }}>This key can't open your recordings. Cowork only knows what you tell it.</T></View>
        </Animated.View> : null}
      </Card>
    </Swap>
  );
  return (
    <Page head={<Head title="Plan calls with Cowork" />} foot={<Btn label="Open Sarvam Cowork" onPress={() => void Linking.openURL(COWORK).catch(() => setProblem("We could not open Cowork. Go to indus.sarvam.ai."))} />}>
      <View style={{ gap: 16, paddingTop: 14 }}>
        <T s={17} style={{ lineHeight: 25 }}>Sarvam Cowork can find a free time in your calendar and add a call home, with the first sentence ready in their language.</T>
        <Come><Spot id="cowork">
          <Card style={{ gap: 12 }}>
            <Planned name={name} question={question} lang={lang} />
            <View style={{ height: 1, backgroundColor: C.line }} />
            <View><T s={18} w={600}>See what Cowork gets from us</T><T c={C.grey} style={{ marginTop: 3 }}>This asks the same tool that Cowork uses, live. Cowork then adds the time from your calendar.</T></View>
            {asked && !plan ? <Soon lines={3} /> : null}
            {plan ? (
              <Come><View style={{ borderRadius: 16, padding: 14, gap: 4, backgroundColor: "#FFF0F5" }}>
                <T w={600} s={17}>{`Call ${name ?? "Dadi"}`}</T><T c={C.grey}>{plan.minutes} minutes, when your calendar is free</T>
                <T raw s={18} w={600} style={{ marginTop: 8, lineHeight: 27 }}>{plan.say}</T>
                {plan.say_in_english_letters !== plan.say ? <T raw c={C.grey}>{plan.say_in_english_letters}</T> : null}
              </View></Come>
            ) : null}
            {missed ? <Problem>{missed}</Problem> : null}
            <Btn small tone="pink" busy={asked} label={plan ? "Ask it again" : "Try it now"} onPress={() => void attempt()} />
          </Card>
        </Spot></Come>
        {known ? [askIt, connect] : [connect, askIt]}
        {problem && !me.demo ? <View style={{ gap: 12 }}><Problem>{problem}</Problem>{key ? null : <Btn tone="light" label="Try again" onPress={() => { setProblem(null); setTries(tries + 1); }} />}</View> : null}
      </View>
    </Page>
  );
}

/** What it leads to: the call, as it would stand in the calendar next Sunday. */
function Planned({ name, question, lang }: { name?: string; question?: string; lang?: Lang }) {
  const [day] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), now.getDate() + (7 - now.getDay())); });
  const tongue = lang && LANGS[lang] ? LANGS[lang].name : null;
  return (
    <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
      <View style={{ width: 62, borderRadius: 16, overflow: "hidden", backgroundColor: C.mist, alignItems: "center" }}>
        <View style={{ alignSelf: "stretch", alignItems: "center", backgroundColor: C.deep, paddingVertical: 3 }}><T s={13} w={600} c="#FFFFFF">Sun</T></View>
        <T s={27} w={700} style={{ paddingVertical: 6 }}>{day.getDate()}</T>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T s={14} c={C.grey}>For example</T>
        <T s={18} w={600} numberOfLines={1}>{name ? `Call ${name}` : "Call home"}, 6:00 pm</T>
        <T c={C.grey} style={{ lineHeight: 21 }}>{question ? `Ask “${question}” in ${tongue ?? "their language"}` : `With your first sentence in ${tongue ?? "their language"}`}</T>
      </View>
    </View>
  );
}
/** The arrow of a part that folds: to the right when it is shut, down when it is open. */
function Turn({ on }: { on: boolean }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = withSpring(on ? 1 : 0, { stiffness: 320, damping: 26 }); }, [k, on]);
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${k.value * 90}deg` }] }));
  return <Animated.View style={turn}><Icon name="next" size={20} color={C.grey} /></Animated.View>;
}
function Step({ no, children }: { no: number; children: ReactNode }) {
  return (
    <View style={{ flexDirection: "row", gap: 12 }}>
      <View style={{ width: 26, height: 26, marginTop: -2, borderRadius: 13, backgroundColor: C.blush, alignItems: "center", justifyContent: "center" }}><T s={14} w={700} c="#9C1548">{no}</T></View>
      <View style={{ flex: 1, gap: 9 }}>{children}</View>
    </View>
  );
}
function CopyRow({ value, label, done, disabled, onPress }: { value: string; label: string; done: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: C.mist, borderRadius: 27, paddingLeft: 17, paddingRight: 5, paddingVertical: 5 }}>
      <T s={14.5} numberOfLines={1} style={{ flex: 1 }}>{value}</T>
      <Btn small tone="pink" label={done ? "Copied" : "Copy"} accessibilityLabel={done ? "Copied" : label} icon={done ? "check" : "copy"} disabled={disabled} onPress={onPress} />
    </View>
  );
}
