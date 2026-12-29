import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import type { Gender, Lang } from "../lib/languages";
import { LANG_CODES, LANGS } from "../lib/languages";
import { invited } from "../lib/pending";
import { setMe, signUp, useStore } from "../lib/store";
import { readCode } from "../lib/vault";
import { Btn, Chips, Field, Head, Page, Pick, Problem, Swap, T } from "../ui/kit";
import { Faces } from "../ui/face";
import { C } from "../ui/theme";

/** The code in an invite link sits behind a #, which browsers never send to a server. */
const fromLink = () => (Platform.OS === "web" && typeof window !== "undefined" ? readCode(decodeURIComponent(window.location.hash.slice(1))) : null);

export default function Join() {
  const me = useStore((s) => s.me), family = useStore((s) => s.family), mine = me.joined && !me.demo && !!family;
  const [name, setName] = useState(mine ? me.name : ""), [lang, setLang] = useState<Lang>(me.lang), [gender, setGender] = useState<Gender>(me.gender), [face, setFace] = useState(me.face);
  const [code, setCode] = useState(() => invited.code || fromLink() || ""), [has, setHas] = useState(!!code), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  // The code is taken out of the address bar, once the router has finished writing its own address there.
  useEffect(() => {
    invited.code = "";
    if (!fromLink()) return;
    const wipe = setTimeout(() => window.history.replaceState(window.history.state, "", window.location.pathname), 600);
    return () => clearTimeout(wipe);
  }, []);

  // The button wakes up once there is a name and, for a family that is here already, a whole code of 20 letters.
  const ready = !!name.trim() && (!has || code.replace(/[^a-z0-9]/gi, "").length >= 20);
  const go = async () => {
    if (!ready) return;
    // Joining another family would throw away the only key this phone has to its own.
    if (mine && has && readCode(code) !== family.code) return setProblem("You are already in a family here. Sign out first, under Profile and settings.");
    setBusy(true);
    setProblem(null);
    try {
      await signUp({ name: name.trim(), lang, gender, face }, has ? code : undefined);
      if (has) { if (router.canDismiss()) router.dismissAll(); router.replace("/home"); }
      else router.push("/invite");
    } catch (error) {
      setProblem(error instanceof Error && error.message.includes("code") ? error.message : "We can't reach Ghar FM. Check the internet and try again.");
    } finally { setBusy(false); }
  };
  return (
    <Page head={<Head title="Sign up" />} foot={<>{problem ? <Problem>{problem}</Problem> : null}<Btn label={has ? "Join the family" : "Start our family"} busy={busy} disabled={!ready} onPress={() => void go()} /></>}>
      <View style={{ gap: 24, paddingTop: 14 }}>
        <View style={{ gap: 8 }}>
          <T s={18} w={600}>Is your family here already?</T>
          <Pick label="Is your family here already?" options={[{ value: "new", label: "No, start one" }, { value: "code", label: "Yes, I have a code" }]} on={has ? "code" : "new"} onPick={(value) => { setHas(value === "code"); setProblem(null); }} />
        </View>
        {has ? (
          <Swap id="code" style={{ gap: 8 }}>
            <T s={18} w={600}>Your family's code</T>
            <Field accessibilityLabel="Family code" value={code} onChangeText={setCode} placeholder="ABCD-EFGH-JKMN-PQRS-TVWX" autoCapitalize="characters" maxLength={30} style={{ fontSize: 17 }} />
            <T c={C.grey}>It is also the key that unlocks your family's recordings on this phone.</T>
          </Swap>
        ) : null}
        <View style={{ gap: 8 }}><T s={18} w={600}>What does your family call you?</T><Field accessibilityLabel="Your name" value={name} onChangeText={setName} maxLength={14} /><Faces on={face} onPick={setFace} /></View>
        <View style={{ gap: 8 }}>
          <T s={18} w={600}>Which language do you want to hear?</T>
          <T c={C.grey}>You can speak in any language.</T>
          <Chips raw options={LANG_CODES.map((value) => ({ value, label: LANGS[value].own }))} on={[lang]} onPick={(next) => { setLang(next); if (!mine) setMe({ lang: next }); }} />
        </View>
        <View style={{ gap: 8 }}>
          <T s={18} w={600}>Who should read your words?</T>
          <T c={C.grey}>Your real voice always plays first. In other languages, a ready-made voice reads for you. We never copy yours.</T>
          <Pick label="Who should read your words?" options={[{ value: "female" as Gender, label: "A woman's voice" }, { value: "male" as Gender, label: "A man's voice" }]} on={gender} onPick={setGender} />
        </View>
      </View>
    </Page>
  );
}
