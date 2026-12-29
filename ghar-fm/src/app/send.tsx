import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { clock, SAMPLE_SHOW, wholeOf, type Show } from "../lib/family";
import { feel } from "../lib/feel";
import { LANG_CODES, LANGS, type Lang } from "../lib/languages";
import { mix, type Mixed } from "../lib/mix";
import { useOwnWords, textsOf } from "../lib/own";
import { useSound } from "../lib/player";
import { newestShow, refresh, useStore, voicedFor } from "../lib/store";
import { labelOf } from "../tape/flight";
import { Tape } from "../tape/tape";
import { Icon } from "../ui/icons";
import { Btn, Card, Chips, Dots, Head, Page, Problem, Round, Soon, Swap, T } from "../ui/kit";
import { C, useScreen } from "../ui/theme";
import { Spot, useAct } from "../tour/spot";

const fileOf = (no: number, lang: Lang, { bytes }: Mixed) => new File([bytes], `Ghar-FM-${no}-${LANGS[lang].name}.mp3`, { type: "audio/mpeg" });
function save(file: File) {
  const url = URL.createObjectURL(file), link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** A whole show as one audio file. Dadi hears it in the family group, like any other voice message. */
export default function Send() {
  const { show: id } = useLocalSearchParams<{ show?: string }>(), shows = useStore((s) => s.shows), show = shows.find((one) => one.id === id) ?? (!id || id === SAMPLE_SHOW.id ? SAMPLE_SHOW : null);
  // Another show is never sent in its place without a word. The key starts it afresh when the show changes.
  return show ? <SendShow key={show.id} show={show} /> : <Gone />;
}
/** A demo show is gone once the page is loaded again. The shows of a real family may still be on their way, so they are looked up first. */
function Gone() {
  const demo = useStore((s) => !!s.me.demo), newest = useStore(newestShow), [looked, setLooked] = useState(demo);
  useEffect(() => { if (demo) return; let alive = true; const done = () => { if (alive) setLooked(true); }; Promise.resolve(refresh()).then(done, done); return () => { alive = false; }; }, [demo]);
  return (
    <Page head={<Head title="Send the show" />} foot={looked ? <Btn label={`Send show ${newest.no}`} onPress={() => router.setParams({ show: newest.id })} /> : undefined}>
      <View style={{ paddingTop: 14 }}>
        {looked ? <Card style={{ gap: 4 }}><T s={18} w={600}>This show is gone</T><T s={16} c={C.grey}>{demo ? "The demo stores nothing, so your show was not kept." : "It is not among your family's shows any more."}</T></Card> : <Card><Soon lines={2} /></Card>}
      </View>
    </Page>
  );
}

function SendShow({ show }: { show: Show }) {
  const me = useStore((s) => s.me), { w } = useScreen(), sound = useSound();
  const [lang, setLang] = useState<Lang>(me.lang), [made, setMade] = useState<Partial<Record<Lang, Mixed>>>({}), [problem, setProblem] = useState<string | null>(null), [tries, setTries] = useState(0);
  useOwnWords(textsOf(show));
  const ready = made[lang];
  useEffect(() => {
    if (ready) return;
    let alive = true;
    voicedFor(show, lang).then((voiced) => mix(wholeOf(show, voiced, lang))).then(
      (mixed) => { if (alive) { setMade((all) => ({ ...all, [lang]: mixed })); feel.good(); } },
      (error: unknown) => { if (alive) setProblem(error instanceof Error && !(error instanceof DOMException) ? error.message : "That did not work. Please try again."); },
    );
    return () => { alive = false; };
  }, [lang, ready, show, tries]);
  const file = useMemo(() => (ready ? fileOf(show.no, lang, ready) : null), [lang, ready, show.no]);
  const shares = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });
  // Closing the phone's own menu without choosing anybody is not a mistake.
  const send = () => { if (file) { sound.stop(); navigator.share({ files: [file] }).catch((error: Error) => { if (error.name !== "AbortError") save(file); }); } };
  useAct("send", ready ? () => { if (sound.on !== lang) sound.toggle(lang, ready.voice); } : null);
  const label = labelOf(show);
  return (
    <Page head={<Head title="Send the show" />} foot={shares
      ? <><Btn tone="call" icon="send" label="Send on WhatsApp" onPress={send} /><Btn tone="light" label="Save the audio" onPress={() => { if (file) save(file); }} /></>
      : <Btn tone="call" icon="send" label="Save the audio" busy={!file && !problem} disabled={!file} onPress={() => { if (file) save(file); }} />}>
      <View style={{ gap: 24, paddingTop: 14 }}>
        <View style={{ alignItems: "center" }}><Tape width={Math.min(260, w - 120)} label={label} lying /></View>
        <View><T s={23} w={700}>One audio for the family group</T><T s={16} c={C.grey} style={{ marginTop: 5 }}>Nobody needs the app. They hear each real voice first, then the same words in their language.</T></View>
        <View style={{ gap: 8 }}>
          <T s={18} w={600}>Which language do they understand?</T>
          <Chips raw options={LANG_CODES.map((value) => ({ value, label: LANGS[value].own }))} on={[lang]} onPick={(next) => { sound.stop(); setProblem(null); setLang(next); }} />
        </View>
        <Spot id="send"><Swap id={problem ? "problem" : ready ? `ready-${lang}` : "making"}>
          {problem ? <View style={{ gap: 12 }}><Problem>{problem}</Problem><Btn label="Try again" onPress={() => { setProblem(null); setTries(tries + 1); }} /></View> : (
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 84 }}>
              {ready ? <Round icon={sound.on === lang ? "pause" : "play"} label={sound.on === lang ? "Stop" : "Listen first"} size={52} tint={C.ink} onPress={() => sound.toggle(lang, ready.voice)} /> : <View style={{ width: 52, height: 52, alignItems: "center", justifyContent: "center" }}><Dots /></View>}
              <View style={{ flex: 1 }}><T s={18} w={600}>{ready ? "Ready to send" : "Putting the show in one file"}</T><T raw c={C.grey}>{ready ? `${LANGS[lang].own}, ${clock(ready.secs)}` : LANGS[lang].own}</T></View>
            </Card>
          )}
        </Swap></Spot>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><Icon name="lock" size={17} color={C.deep} /><T s={14} c={C.grey} style={{ flex: 1 }}>This file is not locked. Whoever gets it can hear it, so send it only to family.</T></View>
      </View>
    </Page>
  );
}
