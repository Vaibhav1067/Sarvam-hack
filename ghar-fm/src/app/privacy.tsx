import { useEffect, useState } from "react";
import { View } from "react-native";
import { getRandomBytes } from "expo-crypto";
import { deleteMine, rawNote, useStore } from "../lib/store";
import { lock, newCode, newId, openFamily } from "../lib/vault";
import { Btn, Card, Come, Head, Page, Problem, Swap, T } from "../ui/kit";
import { Cipher, Lock } from "../ui/lockup";
import { C } from "../ui/theme";
import { Spot, useAct } from "../tour/spot";

const FACTS = [
  ["Locked before it is saved", "Your phone locks each recording, its words and your name with your family's key. We only store the locked version."],
  ["Only your family has the key", "The key comes from your family's code and stays on your phones. Nobody at Ghar FM can open or listen to a saved recording."],
  ["Heard once, to be translated", "To write down and translate a note, it passes through our server to Sarvam AI. Our server keeps no copy."],
  ["A talk with the host is different", "Sarvam keeps the sound and the words of it in the account of Ghar FM. If you don't want that, record a note yourself."],
  ["Your voice is never copied", "Other languages are read by ready-made voices. We never make an AI copy of anyone in your family."],
];
const EXAMPLE = "Today I made carrot pickle, just the way your grandfather liked it.";

export default function Privacy() {
  const notes = useStore((s) => s.notes), me = useStore((s) => s.me), mine = notes.filter((n) => n.by === me.id), real = notes[0];
  const [shut, setShut] = useState(false), [body, setBody] = useState<string | null>(null), [sure, setSure] = useState(false), [said, setSaid] = useState<string | null>(null), [problem, setProblem] = useState(false);
  // With no note yet, an example is locked right here with a throwaway key.
  const [made] = useState(() => { const random = (n: number) => getRandomBytes(n), id = newId(random); return lock(openFamily(newCode(random)), "note", id, EXAMPLE.repeat(3), random); });
  useEffect(() => { if (real) rawNote().then(setBody, () => {}); }, [real]);
  useEffect(() => { const timer = setTimeout(() => setShut(true), 1500); return () => clearTimeout(timer); }, []);
  useAct("lock", async () => { setShut(false); await new Promise((done) => setTimeout(done, 2600)); setShut(true); await new Promise((done) => setTimeout(done, 900)); });
  const remove = () => { setProblem(false); setSure(false); deleteMine().then((n) => setSaid(n === 1 ? "Your note is deleted." : `Your ${n} notes are deleted.`), () => setProblem(true)); };
  return (
    <Page head={<Head title="Private to your family" />}>
      <Come style={{ marginTop: 14 }}>
        <Spot id="lock"><Card style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}><Lock shut={shut} size={60} /><T s={21} w={600} style={{ flex: 1, lineHeight: 27 }}>{shut ? "This is all we can see" : "This is what your family hears"}</T></View>
          <View style={{ backgroundColor: "rgba(240,67,127,0.09)", borderRadius: 16, padding: 14, overflow: "hidden" }}><Cipher plain={real ? real.text : EXAMPLE} locked={(body ?? made).slice(0, 180)} shut={shut} /></View>
          <T s={14} c={C.grey}>{real ? (body ? "Your newest note, exactly as it is stored." : "Your newest note.") : "An example, locked on this phone just now."}</T>
          <Btn small tone="pink" icon="lock" label={shut ? "Show what our family hears" : "Show what the company sees"} onPress={() => setShut(!shut)} />
        </Card></Spot>
      </Come>
      <View style={{ gap: 20, marginTop: 26 }}>{FACTS.map(([title, text], i) => <Come key={title} i={i + 1}><T s={18} w={600}>{title}</T><T s={16} c={C.grey} style={{ marginTop: 3 }}>{text}</T></Come>)}</View>
      <View style={{ marginTop: 26, gap: 10 }}>
        <T c={C.grey}>If your family loses its code, the recordings can't be opened again, not even by us.</T>
        {said ? <T w={600}>{said}</T> : null}
        {problem ? <Problem>Not everything was deleted. Check the internet and try again.</Problem> : null}
        {mine.length ? (
          <Swap glass id={sure ? "sure" : "ask"}>
            {sure ? <View style={{ flexDirection: "row", gap: 10 }}><Btn tone="light" label="Keep them" style={{ flex: 1 }} onPress={() => setSure(false)} /><Btn tone="red" label={`Delete ${mine.length}`} style={{ flex: 1 }} onPress={remove} /></View>
              : <Btn tone="light" label={mine.length === 1 ? "Delete my note" : `Delete my ${mine.length} notes`} onPress={() => setSure(true)} />}
          </Swap>
        ) : null}
      </View>
    </Page>
  );
}
