import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Share, View } from "react-native";
import { feel } from "../lib/feel";
import { addRelative, ensureFamily, useStore } from "../lib/store";
import { Icon } from "../ui/icons";
import { Btn, Card, Come, Dots, Field, Head, Page, Problem, T } from "../ui/kit";
import { SITE } from "../lib/site";
import { C } from "../ui/theme";
import { tr } from "../lib/words";

const message = (code: string) => `Join our family's radio station on Ghar FM: ${SITE}/join#${code}\n\nKeep this link in the family. It unlocks our recordings.`;

export default function Invite() {
  const code = useStore((s) => s.family?.code), [copied, setCopied] = useState<"code" | "link" | null>(null), [problem, setProblem] = useState<string | null>(null);
  const [name, setName] = useState(""), [phone, setPhone] = useState(""), [added, setAdded] = useState<string | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { void ensureFamily().catch((error: Error) => setProblem(error.message.startsWith("This is only") ? error.message : "We can't reach Ghar FM. Check the internet and try again.")); }, []);
  const copy = async (what: "code" | "link") => { if (!code) return; await Clipboard.setStringAsync(what === "code" ? code : tr(message(code))); feel.good(); setCopied(what); };
  const number = phone.replace(/[^\d+]/g, ""), whole = !!name.trim() && number.length >= 8;
  const add = async () => {
    if (!whole) return;
    setProblem(null);
    setBusy(true);
    try {
      await addRelative({ name: name.trim(), phone: number });
      feel.good();
      setAdded(name.trim());
      setName("");
      setPhone("");
    } catch { setProblem("That was not saved. Check the internet and try again."); } finally { setBusy(false); }
  };
  return (
    <Page head={<Head title="Bring everyone in" />} foot={<Btn label="Go to your station" onPress={() => { if (router.canDismiss()) router.dismissAll(); router.replace("/home"); }} />}>
      <View style={{ gap: 16, paddingTop: 14 }}>
        <Come>
          <Card style={{ alignItems: "center", paddingVertical: 24, gap: 6 }}>
            <T c={C.grey}>Your family's code</T>
            {code ? <T selectable s={27} w={700} style={{ textAlign: "center", letterSpacing: 1.5, lineHeight: 36 }}>{code.slice(0, 14)}{"\n"}{code.slice(15)}</T> : problem ? <View style={{ alignSelf: "stretch" }}><Problem>{problem}</Problem></View> : <View style={{ height: 72, justifyContent: "center" }}><Dots /></View>}
            <View style={{ alignSelf: "stretch", flexDirection: "row", gap: 8, marginTop: 10 }}>
              <Btn small style={{ flex: 1 }} label={copied === "code" ? "Copied" : "Copy code"} icon={copied === "code" ? "check" : undefined} onPress={() => void copy("code")} disabled={!code} />
              {Platform.OS === "web" ? <Btn small style={{ flex: 1.3 }} tone="pink" label={copied === "link" ? "Copied" : "Copy invite link"} icon={copied === "link" ? "check" : undefined} disabled={!code} onPress={() => void copy("link")} /> : <Btn small style={{ flex: 1.3 }} tone="pink" label="Send invite" disabled={!code} onPress={() => { if (code) void Share.share({ message: tr(message(code)) }).catch(() => {}); }} />}
            </View>
            <View style={{ flexDirection: "row", gap: 9, alignItems: "center", marginTop: 14 }}><Icon name="lock" size={18} color={C.deep} /><T s={14} c={C.grey} style={{ flexShrink: 1 }}>This code is the key to your recordings. We don't have it, so keep it safe and share it only with family. You also need it to sign in.</T></View>
          </Card>
        </Come>
        <Come i={1}>
          <Card style={{ gap: 12 }}>
            <T s={18} w={600}>Someone without the app?</T>
            <T c={C.grey} style={{ marginTop: -8 }}>Add their number. Your show will tell you when to ring them, and Call opens your phone.</T>
            <Field accessibilityLabel="Their name" value={name} onChangeText={(next) => { setName(next); setAdded(null); }} placeholder="What you call them" maxLength={24} />
            <Field accessibilityLabel="Their phone number" value={phone} onChangeText={(next) => { setPhone(next); setAdded(null); }} placeholder="Phone number" keyboardType="phone-pad" maxLength={18} />
            <Btn tone="pink" label={added ? `${added} is in the family` : "Add them"} icon={added ? "check" : undefined} busy={busy} disabled={!whole && !added} onPress={() => void add()} />
            {Platform.OS === "web" ? <Btn tone="light" icon="send" label="Or send them a link" onPress={() => router.push("/easy")} /> : null}
          </Card>
        </Come>
        {problem && code ? <Problem>{problem}</Problem> : null}
      </View>
    </Page>
  );
}
