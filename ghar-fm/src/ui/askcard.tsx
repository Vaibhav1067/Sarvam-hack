/** The point of the app: one person, one reason, one big green button. */
import { router, type Href } from "expo-router";
import { View } from "react-native";
import { SAMPLE, type FaceId, type Show } from "../lib/family";
import { get } from "../lib/store";
import { Face } from "./face";
import { Btn, Card, T } from "./kit";
import { C } from "./theme";
import { textsOf, useOwnWords } from "../lib/own";
import { tr, useWords } from "../lib/words";

export const callee = (show: Show) => {
  const item = show.items.find((i) => i.name === show.call.name);
  return { face: (item?.face ?? "dadi") as FaceId, lang: item?.spoken ?? item?.lang ?? "hi-IN", sample: item?.sample ?? false };
};
export function callHref(show: Show): Href {
  const { face, sample } = callee(show);
  return { pathname: "/call", params: { name: show.call.name, face, reason: show.call.reason, question: show.call.question, asked: show.sample ? "1" : "", sample: sample ? "1" : "" } };
}
export const callFrom = (show: Show) => router.push(callHref(show));
export function AskCard({ show, me }: { show: Show; me: string }) {
  const { face } = callee(show), { question } = show.call;
  useOwnWords(textsOf(show));
  const english = useWords() === "en-IN", asked = english ? `${question[0]!.toLowerCase()}${question.slice(1)}` : tr(question);
  return (
    <Card>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        <Face id={face} size={50} free={show.sample} />
        <View style={{ flex: 1 }}>
          <T s={17} w={600}>{show.sample ? `${show.call.name} asked you` : `Call ${show.call.name} today`}</T>
          <T c={C.grey} numberOfLines={2}>{show.call.reason}</T>
        </View>
      </View>
      <T raw s={21} w={600} style={{ marginTop: 12, marginBottom: 14, lineHeight: 27 }}>{show.sample ? `“${tr(me)}, ${asked}”` : tr(`Ask: “${question}”`)}</T>
      <Btn tone="call" icon="call" label={`Call ${show.call.name}`} onPress={() => callFrom(show)} />
    </Card>
  );
}
/** The face someone chose for themselves, else the sample's, else a plain one. */
export const faceFor = (name: string): FaceId => {
  const { notes, presence } = get(), chosen = [...presence, ...notes].find((who) => who.name === name && who.face)?.face;
  return chosen ?? Object.values(SAMPLE).find((p) => p.name === name)?.face ?? "ravi";
};
