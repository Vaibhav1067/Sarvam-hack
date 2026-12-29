import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { feel } from "../lib/feel";
import { linkOf, type Guest } from "../lib/guest";
import { LANG_CODES, LANGS, type Gender, type Lang } from "../lib/languages";
import { trying } from "../lib/pending";
import { guestFor, useStore } from "../lib/store";
import { textIn, tr } from "../lib/words";
import { Icon } from "../ui/icons";
import { Btn, Card, Chips, Come, Field, Head, Page, Pick, Problem, T } from "../ui/kit";
import { C } from "../ui/theme";
import { scroller, Spot, useAct } from "../tour/spot";

/** Makes a link for somebody who will never sign up: they press it, listen, and speak. */
export default function Easy() {
  const demo = useStore((s) => !!s.me.demo);
  const [name, setName] = useState(demo ? tr("Dadi") : ""), [lang, setLang] = useState<Lang>("hi-IN"), [gender, setGender] = useState<Gender>("female");
  const [guest, setGuest] = useState<Guest | null>(null), [message, setMessage] = useState(""), [busy, setBusy] = useState(false), [copied, setCopied] = useState(false), [problem, setProblem] = useState<string | null>(null);
  /** The link is for exactly what is written above it, so any change there takes it away. */
  const change = (then: () => void) => { setGuest(null); setCopied(false); setProblem(null); then(); };
  const make = async () => {
    if (!name.trim()) return;
    setBusy(true);
    setProblem(null);
    try {
      const who = await guestFor({ name: name.trim(), lang, gender });
      // Written now, not when Send is pressed: a phone opens its menu only right after a press.
      setMessage(`${await textIn(who.lang, "Your family's radio has a question for you. Press this link, listen, and speak.")}\n${linkOf(who)}`);
      setGuest(who);
      feel.good();
      // It comes at the end of the page, just above the button that was pressed.
      setTimeout(() => scroller.view?.scrollToEnd({ animated: true }), 80);
    }
    catch (error) { setProblem(error instanceof Error && error.message.startsWith("This is only") ? error.message : "We can't reach Ghar FM. Check the internet and try again."); }
    finally { setBusy(false); }
  };
  const look = (who: Guest) => { trying.now = who; router.push("/bolo"); };
  useAct("easy", async () => { look(guest ?? (await guestFor({ name: name.trim() || tr("Dadi"), lang, gender }))); });
  const copy = async () => { await Clipboard.setStringAsync(message); feel.good(); setCopied(true); };
  // The phone's own menu hands the link straight to WhatsApp. A web address for WhatsApp would show it to a server on the way.
  const shares = typeof navigator !== "undefined" && !!navigator.share;
  const send = () => { navigator.share({ text: message }).catch((error: Error) => { if (error.name !== "AbortError") void copy(); }); };
  return (
    <Page head={<Head title="A link, not an app" />} foot={guest
      ? <>{shares ? <Btn tone="call" icon="send" label="Send on WhatsApp" onPress={send} /> : null}<Btn tone={shares ? "light" : "call"} icon={copied ? "check" : undefined} label={copied ? "Copied" : "Copy the link"} onPress={() => void copy()} /></>
      : <Btn label="Make the link" busy={busy} disabled={!name.trim()} onPress={() => void make()} />}>
      <View style={{ gap: 24, paddingTop: 14 }}>
        <Spot id="easy"><T s={17} style={{ lineHeight: 25 }}>They press your link and hear a question in their language. Then they press one big button and speak. No sign up, no typing.</T></Spot>
        <View style={{ gap: 8 }}><T s={18} w={600}>What do you call them?</T><Field accessibilityLabel="Their name" value={name} onChangeText={(next) => change(() => setName(next))} placeholder="What you call them" maxLength={24} /></View>
        <View style={{ gap: 8 }}><T s={18} w={600}>Which language do they understand?</T><Chips raw options={LANG_CODES.map((value) => ({ value, label: LANGS[value].own }))} on={[lang]} onPick={(next) => change(() => setLang(next))} /></View>
        <View style={{ gap: 8 }}><T s={18} w={600}>Who should read their words to others?</T><Pick label="Who should read their words to others?" options={[{ value: "female" as Gender, label: "A woman's voice" }, { value: "male" as Gender, label: "A man's voice" }]} on={gender} onPick={(next) => change(() => setGender(next))} /></View>
        {guest ? (
          <Come><Card style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Icon name="check" size={22} color={C.call} /><T s={18} w={600} style={{ flex: 1 }}>The link is ready</T></View>
            <T c={C.grey}>{demo ? "This one opens the demo, on any phone. Nothing is stored." : "The same link works every week. It opens your family's recordings, so send it only to them."}</T>
            <Btn small tone="pink" label="See what they see" onPress={() => look(guest)} />
          </Card></Come>
        ) : null}
        {problem ? <Problem>{problem}</Problem> : null}
      </View>
    </Page>
  );
}
