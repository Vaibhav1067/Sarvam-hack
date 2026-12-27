import { SITE } from "../lib/site";
import * as Clipboard from "expo-clipboard";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, View } from "react-native";
import { ask, type Plan } from "../lib/ask";
import { feel } from "../lib/feel";
import { LANGS, type Lang } from "../lib/languages";
import { ensureFamily, pass, useStore } from "../lib/store";
import { Icon } from "../ui/icons";
import { Btn, Card, Come, Dots, Head, Page, Problem, T } from "../ui/kit";
import { C } from "../ui/theme";
import { tr } from "../lib/words";

const ADDRESS = `${SITE}/api/cowork`, COWORK = "https://indus.sarvam.ai/indus";

/** Connects Sarvam Cowork to Ghar FM, so that a call home gets a place in the calendar. */
export default function Cowork() {
  const { name, question, lang } = useLocalSearchParams<{ name?: string; question?: string; lang?: Lang }>(), me = useStore((s) => s.me);
  const [key, setKey] = useState<string | null>(null), [copied, setCopied] = useState<"address" | "key" | "words" | null>(null), [problem, setProblem] = useState<string | null>(null);
  const [tries, setTries] = useState(0);
  useEffect(() => {
    let alive = true;
    ensureFamily().then(ask.coworkKey).then((got) => { if (alive) setKey(got.key); }, (error: Error) => { if (alive) setProblem(error.message); });
    return () => { alive = false; };
  }, [tries]);
  const [plan, setPlan] = useState<Plan | null>(null), [asked, setAsked] = useState(false), [missed, setMissed] = useState<string | null>(null);
  const attempt = async () => {
    setAsked(true);
    setMissed(null);
    try { setPlan(await ask.coworkTry(await pass(), { name: name ?? "Dadi", language: lang && LANGS[lang] ? lang : "hi-IN", speaker_gender: me.gender })); feel.good(); } catch (error) { setMissed(error instanceof Error ? error.message : "That did not work. Please try again."); } finally { setAsked(false); }
  };
  const copy = async (what: "address" | "key" | "words", value: string) => { await Clipboard.setStringAsync(value); feel.good(); setCopied(what); };
  const speaks = lang && LANGS[lang] ? `They speak ${LANGS[lang].name}.` : "", asking = question ? `I want to ask: “${question}”` : "";
  const words = name
    ? [`Use Ghar FM to plan a call to ${name}.`, speaks, asking, "Find 15 free minutes in my calendar this week, show me the time, and add the call once I say yes."].filter(Boolean).map(tr).join(" ")
    : tr("Every Sunday morning, ask me who in my family I want to call this week. Use Ghar FM to plan the call, find 15 free minutes in my calendar, and add it once I say yes.");
  return (
    <Page head={<Head title="Plan calls with Cowork" />} foot={<Btn label="Open Sarvam Cowork" onPress={() => void Linking.openURL(COWORK).catch(() => setProblem("We could not open Cowork. Go to indus.sarvam.ai."))} />}>
      <View style={{ gap: 16, paddingTop: 14 }}>
        <T s={17} style={{ lineHeight: 25 }}>Sarvam Cowork can find a free time in your calendar and add a call home, with the first sentence ready in their language.</T>
        <Come>
          <Card style={{ gap: 12 }}>
            <T s={18} w={600}>{name ? `Ask it to plan your call to ${name}` : "Ask it for a call every week"}</T>
            <T raw selectable style={{ lineHeight: 22 }}>{words}</T>
            <Btn small tone="pink" label={copied === "words" ? "Copied" : "Copy these words"} icon={copied === "words" ? "check" : undefined} onPress={() => void copy("words", words)} />
          </Card>
        </Come>
        <Come i={1}>
          <Card style={{ gap: 12 }}>
            <View><T s={18} w={600}>See what Cowork gets from us</T><T c={C.grey} style={{ marginTop: 3, lineHeight: 21 }}>This asks the same tool that Cowork uses, live. Cowork then adds the time from your calendar.</T></View>
            {plan ? (
              <View style={{ borderRadius: 18, padding: 14, gap: 4, backgroundColor: "#FFF0F5", borderLeftWidth: 5, borderLeftColor: C.pink }}>
                <T w={600} s={17}>{`Call ${name ?? "Dadi"}`}</T><T c={C.grey}>{plan.minutes} minutes, when your calendar is free</T>
                <T raw s={18} w={600} style={{ marginTop: 8, lineHeight: 27 }}>{plan.say}</T>
                {plan.say_in_english_letters !== plan.say ? <T raw c={C.grey}>{plan.say_in_english_letters}</T> : null}
              </View>
            ) : null}
            {missed ? <Problem>{missed}</Problem> : null}
            {asked ? <View style={{ minHeight: 44, justifyContent: "center", alignItems: "center" }}><Dots /></View> : <Btn small tone="pink" label={plan ? "Ask it again" : "Try it now"} onPress={() => void attempt()} />}
          </Card>
        </Come>
        <Come i={2}>
          <Card style={{ gap: 14 }}>
            <View><T s={18} w={600}>Connect it once</T><T c={C.grey} style={{ marginTop: 3, lineHeight: 21 }}>In Cowork, open Connectors and choose Add Custom MCP. Paste the address, choose “API key, one shared key for everyone”, and paste your key. Connect your calendar there too.</T></View>
            <View style={{ gap: 7 }}><T w={600}>Address</T><T selectable c={C.grey}>{ADDRESS}</T><Btn small tone="light" label={copied === "address" ? "Copied" : "Copy address"} icon={copied === "address" ? "check" : undefined} onPress={() => void copy("address", ADDRESS)} /></View>
            {me.demo ? <T c={C.grey}>Sign up to get a key for your own family.</T> : (
              <View style={{ gap: 7 }}><T w={600}>Your key</T><T c={C.grey}>{key ? `${key.slice(0, 11)}${"•".repeat(12)}` : problem ? "Not ready" : "Getting your key"}</T><Btn small tone="light" label={copied === "key" ? "Copied" : "Copy key"} icon={copied === "key" ? "check" : undefined} disabled={!key} onPress={() => { if (key) void copy("key", key); }} /></View>
            )}
            <View style={{ flexDirection: "row", gap: 9, alignItems: "center" }}><Icon name="lock" size={18} color={C.deep} /><T s={14} c={C.grey} style={{ flexShrink: 1 }}>This key can't open your recordings. Cowork only knows what you tell it.</T></View>
          </Card>
        </Come>
        {problem && !me.demo ? <View style={{ gap: 12 }}><Problem>{problem}</Problem><Btn tone="light" label="Try again" onPress={() => { setProblem(null); setTries(tries + 1); }} /></View> : null}
      </View>
    </Page>
  );
}
