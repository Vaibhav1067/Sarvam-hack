import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { LANGS, type Gender } from "../lib/languages";
import { get, leaveFamily, setMe, updateMe, useStore } from "../lib/store";
import { Art } from "../tape/art";
import { useSkin } from "../tape/stand";
import { Face, Faces } from "../ui/face";
import { Icon } from "../ui/icons";
import { Btn, Card, Chips, Field, Head, Page, Pick, Press, Swap, T, useNow, Way } from "../ui/kit";
import { LangRow } from "../ui/langrow";
import { C } from "../ui/theme";

export default function Profile() {
  const me = useStore((s) => s.me), free = useStore((s) => s.free), [leaving, setLeaving] = useState(false), now = useNow(), skin = useSkin();
  // The family hears about changes once, when this page closes.
  const before = useRef(me);
  useEffect(() => { const old = before.current; return () => { const now = get().me; if (now !== old && now.id === old.id) void updateMe(); }; }, []);
  const times = ["Mornings", "Evenings", "Weekends"];
  return (
    <Page head={<Head title="Profile and settings" />}>
      <LinearGradient colors={["#D42F6B", "#B01E57"]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ marginTop: 14, borderRadius: 26, paddingTop: 34, overflow: "hidden", boxShadow: "0 12px 24px rgba(138,31,74,0.28)" }}>
        <View style={{ position: "absolute", top: 13, alignSelf: "center", width: 54, height: 10, borderRadius: 5, backgroundColor: "#FFD9E6", boxShadow: "inset 0 2px 3px #6B1538" }} />
        <View style={{ flexDirection: "row", gap: 16, alignItems: "center", paddingHorizontal: 17 }}>
          <Face id={me.face} size={76} free={free > now} ring={3} />
          <View style={{ flex: 1 }}><T s={28} w={700} c="#FFFFFF" numberOfLines={1}>{me.name.trim() || "You"}</T><T c="#FFFFFF" style={{ marginTop: 3 }}>Reporter for your family's station</T></View>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", backgroundColor: C.yellow, marginTop: 16, paddingVertical: 9, paddingHorizontal: 17 }}><T s={14} w={600}>Ghar FM</T><T s={14} w={600}>Listens in {LANGS[me.lang].name}</T></View>
      </LinearGradient>
      <View style={{ gap: 24, marginTop: 24 }}>
        <View style={{ gap: 8 }}><T s={18} w={600}>Your family calls you</T><Field accessibilityLabel="Your family calls you" value={me.name} onChangeText={(name) => setMe({ name })} maxLength={14} /><View style={{ marginTop: 4 }}><Faces on={me.face} onPick={(face) => setMe({ face })} /></View></View>
        <View style={{ gap: 8 }}><T s={18} w={600}>You listen in</T><LangRow /></View>
        <View style={{ gap: 8 }}><T s={18} w={600}>Read my words in</T><Pick label="Read my words in" options={[{ value: "female" as Gender, label: "A woman's voice" }, { value: "male" as Gender, label: "A man's voice" }]} on={me.gender} onPick={(gender) => setMe({ gender })} /></View>
        <View style={{ gap: 8 }}>
          <View><T s={18} w={600}>Good times to call you</T><T c={C.grey}>Your family sees this when you say you're free.</T></View>
          <Chips many options={times.map((value) => ({ value, label: value }))} on={me.times} onPick={(t) => setMe({ times: me.times.includes(t) ? me.times.filter((x) => x !== t) : times.filter((x) => x === t || me.times.includes(x)) })} />
        </View>
        <View style={{ gap: 12 }}>
          {/* Measured like a Way, with the player itself where the others have a badge. */}
          <Press radius={24} onPress={() => router.push("/player")} accessibilityLabel={`Your player: ${skin.name}. Choose another`}>
            <Card style={{ minHeight: 72, borderRadius: 24, paddingVertical: 13, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", gap: 13 }}><Art name={`${skin.id}-thumb`} style={{ width: 40, height: 40 * (410 / 378) }} /><View style={{ flex: 1 }}><T s={16} w={600}>Your player</T><T s={14} c={C.grey}>{skin.name}</T></View><Icon name="next" size={20} color={C.grey} /></Card>
          </Press>
          <Way icon="calendar" tint="#5B4A8A" title="Plan calls with Cowork" about="Cowork finds the time" onPress={() => router.push("/cowork")} />
          <Way icon="lock" tint="#17786C" title="Private to your family" about="See what we can and can't open" onPress={() => router.push("/privacy")} />
        </View>
        <Swap glass id={leaving ? "sure" : "leave"}>
          {leaving ? (
            <View style={{ gap: 10 }}><T c={C.grey}>{me.demo ? "You can open the demo again at any time." : "To sign in again you need the family code. It is under Family, then Invite, so save it first."}</T><View style={{ flexDirection: "row", gap: 10 }}><Btn tone="light" label="Stay" style={{ flex: 1 }} onPress={() => setLeaving(false)} /><Btn tone="red" label={me.demo ? "Leave the demo" : "Sign out"} style={{ flex: 1.4 }} onPress={() => { void leaveFamily().then(() => { if (router.canDismiss()) router.dismissAll(); router.replace("/"); }); }} /></View></View>
          ) : <Btn tone="warn" label={me.demo ? "Leave the demo" : "Sign out"} onPress={() => setLeaving(true)} />}
        </Swap>
      </View>
    </Page>
  );
}
