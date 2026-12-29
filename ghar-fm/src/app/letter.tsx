import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { ask, type Letter } from "../lib/ask";
import { feel } from "../lib/feel";
import { languageName, type Gender } from "../lib/languages";
import { pickPhoto, samplePhoto, type Photo } from "../lib/photo";
import { useSound } from "../lib/player";
import { addLetter, nextNumber, pass, useStore } from "../lib/store";
import { Icon } from "../ui/icons";
import { Btn, Card, Come, Field, Head, Page, Pick, Problem, Round, Soon, T } from "../ui/kit";
import { C } from "../ui/theme";
import { Spot, useAct } from "../tour/spot";

const VOICES: { value: Gender; label: string }[] = [{ value: "female", label: "A woman's voice" }, { value: "male", label: "A man's voice" }];
const wrong = (error: unknown) => (error instanceof Error ? error.message : "That did not work. Please try again.");

/** An old letter that half the family can't read becomes a track on the next show. */
export default function OldLetter() {
  const me = useStore((s) => s.me), no = useStore(nextNumber), sound = useSound();
  const [photo, setPhoto] = useState<Photo | null>(null), [letter, setLetter] = useState<Letter | null>(null), [voice, setVoice] = useState<Gender>("male");
  const [from, setFrom] = useState(""), [busy, setBusy] = useState<"reading" | "saving" | null>(null), [problem, setProblem] = useState<string | null>(null);

  const read = async (get: () => Promise<Photo | null>, writer = "") => {
    setProblem(null);
    sound.stop();
    try {
      const got = await get();
      if (!got) return;
      setPhoto(got);
      setLetter(null);
      setFrom(writer);
      setBusy("reading");
      setLetter(await ask.letter(await pass(), { photo: got.base64, reader: me.lang, voice }));
      feel.good();
      return true;
    } catch (error) { setProblem(wrong(error)); return false; } finally { setBusy(null); }
  };
  useAct("letter", busy ? null : () => read(samplePhoto, "Ramesh"));
  const keep = async () => {
    if (!letter) return;
    sound.stop();
    setBusy("saving");
    setProblem(null);
    try { await addLetter(letter, from); feel.good(); router.replace("/home"); } catch (error) { setProblem(wrong(error)); setBusy(null); }
  };
  return (
    <Page head={<Head title="An old letter" />} foot={letter ? <><Btn icon="check" label={`Put it on show ${no}`} busy={busy === "saving"} onPress={() => void keep()} /><Btn tone="light" label="Another letter" onPress={() => { sound.stop(); setLetter(null); setPhoto(null); }} /></> : undefined}>
      <Spot id="letter" style={{ gap: 16, paddingTop: 14 }}>
        {photo ? <Come><Image source={{ uri: photo.uri }} accessibilityLabel="The letter" contentFit="cover" contentPosition="top" style={{ height: 190, borderRadius: 26 }} /></Come> : (
          <T s={17} style={{ lineHeight: 25 }}>Every home has letters that half the family can&apos;t read. Take a photo, and everyone hears it in their own language.</T>
        )}
        {busy === "reading" ? (
          // The same card that the words will stand on, so that nothing jumps when they come.
          <Card style={{ gap: 14 }}><View accessibilityLiveRegion="polite"><T s={18} w={600}>Reading the letter</T><T c={C.grey}>Old handwriting can take up to a minute.</T></View><Soon lines={4} /></Card>
        ) : letter ? (
          <Come>
            <Card style={{ gap: 14 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
                <View style={{ flex: 1 }}><T s={18} w={600}>Written in {languageName(letter.written)}</T><T c={C.grey}>Hear it read aloud</T></View>
                <Round icon={sound.on === "letter" ? "pause" : "play"} label={sound.on === "letter" ? "Stop" : "Hear the letter"} size={50} tint={C.ink} onPress={() => sound.toggle("letter", { text: letter.text, secs: letter.secs, src: letter.audio, type: "audio/mpeg" })} />
              </View>
              <T selectable s={17} style={{ lineHeight: 27 }}>{letter.text}</T>
              {letter.en !== letter.text ? <T selectable c={C.grey} style={{ lineHeight: 22 }}>{letter.en}</T> : null}
              <View style={{ gap: 8 }}><T s={18} w={600}>Who wrote it?</T><Field accessibilityLabel="Who wrote it?" value={from} onChangeText={setFrom} placeholder="Dadaji" maxLength={24} /></View>
            </Card>
          </Come>
        ) : (
          <Come i={1}>
            <Card style={{ gap: 14 }}>
              <T s={18} w={600}>Read it in</T>
              <Pick label="Read it in" options={VOICES} on={voice} onPick={setVoice} />
              {Platform.OS === "web" ? null : <Btn icon="photo" label="Take a photo" onPress={() => void read(() => pickPhoto("camera"))} />}
              <Btn tone={Platform.OS === "web" ? "dark" : "light"} icon={Platform.OS === "web" ? "photo" : undefined} label="Choose a photo" onPress={() => void read(() => pickPhoto("album"))} />
              <Btn small tone="pink" label="Try it with a sample letter" onPress={() => void read(samplePhoto, "Ramesh")} />
            </Card>
          </Come>
        )}
        {problem ? <Problem>{problem}</Problem> : null}
        <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}><Icon name="lock" size={17} color={C.deep} /><T s={14} c={C.grey} style={{ flex: 1 }}>{me.demo ? "The demo is live, and stores nothing." : "The photo is not kept. The words are saved locked, and only your family can open them."}</T></View>
      </Spot>
    </Page>
  );
}
