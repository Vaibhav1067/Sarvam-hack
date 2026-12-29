/** What else the station can do, where nobody has to look for it. */
import { router } from "expo-router";
import { useState } from "react";
import { Platform, View } from "react-native";
import { TINT, type Show } from "../lib/family";
import { canTalk } from "../lib/talk";
import { callFrom } from "./askcard";
import type { IconName } from "./icons";
import { useWords } from "../lib/words";
import { Badge, Come, Press, T } from "./kit";
import { C, useScreen } from "./theme";

export function Things({ show }: { show: Show }) {
  const { wide, full } = useScreen(), lang = useWords();
  // All boxes get the height of the one with the most words. Another language or width is measured anew.
  const kind = `${lang} ${full}`, [tall, setTall] = useState({ kind, high: 0 }), high = tall.kind === kind ? tall.high : 0;
  const all: { icon: IconName; tint: string; title: string; about: string; go: () => void }[] = [
    canTalk ? { icon: "mic", tint: TINT.dadi, title: "Talk to the host", about: "It asks, you just answer", go: () => router.push("/talk") }
      : { icon: "mic", tint: TINT.dadi, title: "Record a note", about: "Hear yourself on air", go: () => router.push("/record") },
    // Mixing the sound needs a browser. In Expo Go these two are left out.
    ...(Platform.OS === "web" ? [
      { icon: "send" as const, tint: "#0E7A43", title: "Send on WhatsApp", about: "One audio, no app needed", go: () => router.push({ pathname: "/send", params: { show: show.id } }) },
      { icon: "family" as const, tint: "#A3341F", title: "A link for Dadi", about: "She only listens and speaks", go: () => router.push("/easy") },
    ] : []),
    { icon: "photo", tint: "#B85A0B", title: "Read an old letter", about: "Heard by everyone", go: () => router.push("/letter") },
    { icon: "search", tint: "#17786C", title: "Find a moment", about: "Ask who said what", go: () => router.push("/shows") },
    { icon: "speaker", tint: TINT.meera, title: "Learn one line", about: "Say it in their language", go: () => callFrom(show) },
    { icon: "video", tint: "#A81550", title: "Send a video wish", about: "You speak, they hear theirs", go: () => router.push("/wish") },
    { icon: "clock", tint: "#5B4A8A", title: "Plan a call", about: "Cowork finds the time", go: () => router.push("/cowork") },
  ];
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: wide ? 14 : 10 }}>
      {all.map(({ icon, tint, title, about, go }, i) => (
        <Come key={title} i={i} style={{ flexBasis: wide && full > 900 ? "23%" : "47%", flexGrow: 1 }}>
          <Press fill radius={24} onPress={go} accessibilityLabel={title} style={{ flex: 1 }}>
            <View style={{ flex: 1, borderRadius: 24, padding: wide ? 15 : 13, gap: 12, backgroundColor: "#FFFFFF", boxShadow: "0 4px 16px rgba(138,31,74,0.12)" }}>
              <Badge icon={icon} tint={tint} />
              <View style={{ minHeight: high }}><View onLayout={(event) => { const now = Math.ceil(event.nativeEvent.layout.height); setTall((was) => (was.kind !== kind ? { kind, high: now } : now > was.high ? { kind, high: now } : was)); }}><T s={wide ? 16 : 15.5} w={600}>{title}</T><T s={14} c={C.grey}>{about}</T></View></View>
            </View>
          </Press>
        </Come>
      ))}
    </View>
  );
}
