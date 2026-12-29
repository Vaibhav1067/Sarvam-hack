import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Linking, Platform, View } from "react-native";
import { ask } from "../lib/ask";
import { feel } from "../lib/feel";
import { LANG_CODES, LANGS, type Lang } from "../lib/languages";
import { ensureFamily, useStore } from "../lib/store";
import { Filmer, LONGEST_WISH, Screen } from "../ui/film";
import { sampleWish } from "../lib/wishes";
import { Btn, Card, Chips, Come, Dots, Head, Page, Pick, Problem, T } from "../ui/kit";
import { C, useScreen } from "../ui/theme";
import { Spot, useAct } from "../tour/spot";

const LOOK_EVERY = 5000, GIVE_UP = 8 * 60_000;

/** The same few seconds twice: as they were said, and as Content Studio gave them back. */
function Sample() {
  const [heard, setHeard] = useState<"hi" | "en">("hi"), [both, setBoth] = useState(false), over = useRef<(() => void) | null>(null), { wide } = useScreen();
  // Runner plays the two after each other: first as it was said, then as it is heard. A phone opens a video in its browser, so there it is left to the person.
  useAct("wish", Platform.OS !== "web" ? null : () => new Promise<void>((done) => { over.current = done; setBoth(true); setHeard("en"); }));
  const ended = () => { if (!both) return; if (heard === "en") setHeard("hi"); else { setBoth(false); over.current?.(); } };
  const words = (
    <>
      <View><T s={18} w={600}>Meera said it in English. Dadi hears Hindi.</T><T c={C.grey} style={{ marginTop: 3 }}>Meera is drawn, so no real family is shown. Sarvam Content Studio really did the dubbing.</T></View>
      <Pick label="What Dadi hears" options={[{ value: "hi", label: "What Dadi hears" }, { value: "en", label: "What Meera said" }]} on={heard} onPick={(which) => { setBoth(false); setHeard(which); over.current?.(); }} />
    </>
  );
  const screen = <Screen key={heard} uri={sampleWish(heard)} play={both} onEnd={ended} />;
  // Upright videos leave room beside them on a computer. The words stand there.
  return wide ? <Card style={{ flexDirection: "row", alignItems: "center", gap: 24 }}><View style={{ width: 300 }}>{screen}</View><View style={{ flex: 1, gap: 16 }}>{words}</View></Card> : <Card style={{ gap: 12 }}>{words}{screen}</Card>;
}
/** Fifteen seconds of you, speaking the language of the one you miss. */
export default function VideoWish() {
  const me = useStore((s) => s.me);
  const [to, setTo] = useState<Lang>(me.lang === "hi-IN" ? "ta-IN" : "hi-IN"), [film, setFilm] = useState<string | null>(null), [at, setAt] = useState<"start" | "working" | "ready">("start"), [url, setUrl] = useState(""), [problem, setProblem] = useState<string | null>(null);
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const dub = async () => {
    if (!film) return;
    setProblem(null);
    setAt("working");
    try {
      const family = await ensureFamily(), { ticket } = await ask.wish(family, { video: film, to, gender: me.gender });
      for (const from = Date.now(); here.current && Date.now() - from < GIVE_UP; ) {
        await new Promise((done) => setTimeout(done, LOOK_EVERY));
        // One slow answer is no reason to give up a video that is already being made, and paid for.
        const now = await ask.wishState(family, ticket).catch(() => null);
        if (!now) continue;
        if (now.state === "ready" && now.url) { setUrl(now.url); setAt("ready"); feel.good(); return; }
        if (now.state === "failed") break;
      }
      throw new Error("The video could not be made this time. Please record it again.");
    } catch (error) { if (here.current) { setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); setAt("start"); } }
  };
  return (
    <Page head={<Head title="A video wish" />} foot={at === "ready" ? <><Btn label="Open the video to save it" onPress={() => void Linking.openURL(url)} /><Btn tone="light" label="Make another" onPress={() => { setFilm(null); setAt("start"); }} /></> : undefined}>
      <View style={{ gap: 16, paddingTop: 14 }}>
        {at === "ready" ? (
          <><T s={21} w={600}>Your wish, in {LANGS[to].name}</T><Screen uri={url} /><T c={C.grey}>We do not keep it, and this link stops working after a while. Save it, then send it to them.</T></>
        ) : at === "working" ? (
          <View accessibilityLiveRegion="polite" style={{ gap: 10 }}><T s={21} w={600}>Putting your wish in {LANGS[to].name}</T><T c={C.grey}>This takes a minute or two. Keep this page open.</T><Dots /></View>
        ) : (
          <>
            <T s={17} style={{ lineHeight: 25 }}>Say happy new year in your language, in {LONGEST_WISH} seconds or less. They see your face and hear the words in theirs, in a ready-made voice.</T>
            {/* The demo can't make one, so there it is not asked for a language either. */}
            {me.demo ? <Come><Spot id="wish"><Sample /></Spot></Come> : <Come><Card style={{ gap: 12 }}><T s={18} w={600}>They understand</T><Chips raw options={LANG_CODES.map((value) => ({ value, label: LANGS[value].own }))} on={[to]} onPick={setTo} /></Card></Come>}
            {me.demo ? <Card style={{ gap: 12 }}><T c={C.grey}>A video costs much more to make than a voice note, so this one needs your own family.</T><Btn label="Sign up" onPress={() => router.push("/join")} /></Card>
              : film ? <View style={{ gap: 10 }}><T s={18} w={600}>Got your wish</T><Btn icon="flip" label={`Put it in ${LANGS[to].name}`} onPress={() => void dub()} /><Btn tone="light" label="Record it again" onPress={() => setFilm(null)} /></View>
                : <Filmer onFilm={(got) => { setProblem(null); setFilm(got); }} onProblem={setProblem} />}
          </>
        )}
        {problem ? <Problem>{problem}</Problem> : null}
      </View>
    </Page>
  );
}
