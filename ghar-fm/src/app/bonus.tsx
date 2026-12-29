import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { feel } from "../lib/feel";
import { nextNumber, set, useStore } from "../lib/store";
import { Tape } from "../tape/tape";
import { Btn, Chips, Head, Page, T } from "../ui/kit";
import { C, useScreen } from "../ui/theme";
import { tr } from "../lib/words";

const ABOUT = ["the pickle", "my exams", "Dadaji", "food, obviously", "nothing much"];
export default function Bonus() {
  const { name = "Dadi" } = useLocalSearchParams<Record<string, string>>(), me = useStore((s) => s.me), no = useStore(nextNumber), { w } = useScreen(), [about, setAbout] = useState<string | null>(null);
  const done = () => { if (about) { set({ bonus: `${me.name} and ${name} talked on the phone about ${about}` }); feel.good(); } router.replace("/home"); };
  return (
    <Page head={<Head title="Your bonus track" onBack={() => router.replace("/home")} />} foot={<Btn tone={about ? "dark" : "light"} label={about ? "Add it to the next show" : "Skip this"} onPress={done} />}>
      <Tape width={w - 40} label={{ lines: me.lang === "en-IN" ? [`${me.name} and ${name}`, about ? `talked about ${about}` : ""] : [`${tr(me.name)}, ${tr(name)}`, about ? tr(about[0]!.toUpperCase() + about.slice(1)) : ""], show: `Ghar FM, show ${no}`, date: "Bonus" }} lying style={{ marginTop: 14 }} />
      <T s={28} w={700} style={{ marginTop: 24 }}>What did you two talk about?</T>
      <T c={C.grey} style={{ marginTop: 8, marginBottom: 16 }}>Just one line for the family. The call itself is never recorded.</T>
      <View><Chips options={ABOUT.map((value) => ({ value, label: value[0]!.toUpperCase() + value.slice(1) }))} on={about ? [about] : []} onPick={setAbout} /></View>
    </Page>
  );
}
