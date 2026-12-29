/** Back into your family on another phone or browser. The family code is what unlocks it, then you say who you are. */
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { invited } from "../lib/pending";
import { peopleOf, signIn, type Member } from "../lib/store";
import { Face } from "../ui/face";
import { Icon } from "../ui/icons";
import { Btn, Card, Come, Field, Head, Page, Press, Problem, T } from "../ui/kit";
import { C } from "../ui/theme";

export default function SignIn() {
  const [code, setCode] = useState(""), [people, setPeople] = useState<Member[] | null>(null), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null);
  const attempt = async (work: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem(null);
    try { await work(); } catch (error) {
      setProblem(error instanceof Error && error.message.includes("code") ? error.message : "We can't reach Ghar FM. Check the internet and try again.");
    } finally { setBusy(false); }
  };
  /** A code has 20 letters. Until they are all there, the button sleeps. */
  const whole = code.replace(/[^a-z0-9]/gi, "").length >= 20;
  const look = () => attempt(async () => setPeople(await peopleOf(code)));
  const enter = (member: Member) => attempt(async () => { await signIn(code, member); if (router.canDismiss()) router.dismissAll(); router.replace("/home"); });
  const asNew = () => { invited.code = code; router.push("/join"); };
  return (
    <Page
      head={<Head title="Sign in" onBack={people ? () => { setPeople(null); setProblem(null); } : undefined} />}
      foot={<>
        {problem ? <Problem>{problem}</Problem> : null}
        {people ? <Btn tone={people.length ? "light" : "dark"} label="I'm new in this family" busy={busy} onPress={asNew} /> : <Btn label="Continue" busy={busy} disabled={!whole} onPress={() => void look()} />}
      </>}
    >
      {people ? (
        <View style={{ gap: 12, paddingTop: 14 }}>
          <T s={23} w={700}>{people.length ? "Who are you?" : "Nobody has signed up here yet"}</T>
          {people.map((person, i) => (
            <Come key={person.by} i={i}><Press radius={26} accessibilityLabel={`I am ${person.name}`} onPress={() => void enter(person)}>
              <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Face id={person.face ?? "kavin"} size={48} /><T s={18} w={600} style={{ flex: 1 }}>{person.name}</T><Icon name="next" size={20} color={C.grey} /></Card>
            </Press></Come>
          ))}
        </View>
      ) : (
        <View style={{ gap: 8, paddingTop: 14 }}>
          <T s={23} w={700}>Your family&apos;s code</T>
          <Field accessibilityLabel="Family code" value={code} onChangeText={setCode} onSubmitEditing={() => { if (whole) void look(); }} placeholder="ABCD-EFGH-JKMN-PQRS-TVWX" autoCapitalize="characters" maxLength={30} style={{ fontSize: 17 }} />
          <T c={C.grey}>There is no password. The code is the key to your family&apos;s recordings. Anyone in your family can find it under Family, then Invite.</T>
        </View>
      )}
    </Page>
  );
}
