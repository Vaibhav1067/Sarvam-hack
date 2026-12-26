import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import type { Gender, Lang } from "../lib/languages";
import { LANG_CODES, LANGS } from "../lib/languages";
import { ensureFamily, joinFamily, setMe, useStore } from "../lib/store";
import { Btn, Chips, Dots, Field, Head, Page, Problem, T } from "../ui/kit";
import { Faces } from "../ui/face";
import { C } from "../ui/theme";

export default function Join() {
  const { code: invited } = useLocalSearchParams<{ code?: string }>(), me = useStore((s) => s.me);
  const [name, setName] = useState(me.name), [lang, setLang] = useState<Lang>(me.lang), [gender, setGender] = useState<Gender>(me.gender), [face, setFace] = useState(me.face);
  const [code, setCode] = useState(""), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);

  const go = async () => {
    if (!name.trim()) return setProblem("Type the name your family calls you.");
    setBusy(true);
    setProblem(null);
    try {
      if (invited) await joinFamily(code);
      else await ensureFamily();
      setMe({ name: name.trim(), lang, gender, face, joined: true });
      if (invited) router.replace("/home");
      else router.push("/invite");
    } catch (error) {
      setProblem(error instanceof Error && error.message.includes("code") ? error.message : "We can't reach Ghar FM. Check the internet and try again.");
    } finally { setBusy(false); }
  };
  return (
    <Page head={<Head title={invited ? "Join your family" : "About you"} />} foot={<>{problem ? <Problem>{problem}</Problem> : null}{busy ? <View style={{ height: 54, alignItems: "center", justifyContent: "center" }}><Dots /></View> : <Btn label={invited ? "Join the family" : "Continue"} onPress={() => void go()} />}</>}>
      <View style={{ gap: 28, paddingTop: 14 }}>
        {invited ? (
          <View style={{ gap: 9 }}>
            <T s={23} w={700}>Your family's code</T>
            <Field accessibilityLabel="Family code" value={code} onChangeText={setCode} placeholder="ABCD-EFGH-JKMN-PQRS-TVWX" autoCapitalize="characters" maxLength={30} style={{ fontSize: 17 }} />
            <T c={C.grey}>It is also the key that unlocks your family's recordings on this phone.</T>
          </View>
        ) : null}
        <View style={{ gap: 9 }}><T s={23} w={700}>What does your family call you?</T><Field accessibilityLabel="Your name" value={name} onChangeText={setName} maxLength={14} /><Faces on={face} onPick={setFace} /></View>
        <View style={{ gap: 9 }}>
          <T s={23} w={700}>Which language do you want to hear?</T>
          <T c={C.grey}>You can speak in any language.</T>
          <Chips options={LANG_CODES.map((value) => ({ value, label: LANGS[value].own }))} on={[lang]} onPick={setLang} />
        </View>
        <View style={{ gap: 9 }}>
          <T s={23} w={700}>Who should read your words?</T>
          <T c={C.grey}>Your real voice always plays first. In other languages, a ready-made voice reads for you. We never copy yours.</T>
          <Chips options={[{ value: "female" as Gender, label: "A woman's voice" }, { value: "male" as Gender, label: "A man's voice" }]} on={[gender]} onPick={setGender} />
        </View>
      </View>
    </Page>
  );
}
