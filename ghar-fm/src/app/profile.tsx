import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { LANG_CODES, LANGS, type Gender } from "../lib/languages";
import { get, leaveFamily, setMe, updateMe, useStore } from "../lib/store";
import { Art } from "../tape/art";
import { ALL } from "../tape/skins";
import { useSkin } from "../tape/stand";
import { Face, Faces } from "../ui/face";
import { Icon } from "../ui/icons";
import { Btn, Card, Chips, Field, Head, Page, Press, Swap, T, useNow } from "../ui/kit";
import { C } from "../ui/theme";

export default function Profile() {
  const me = useStore((s) => s.me), free = useStore((s) => s.free), [leaving, setLeaving] = useState(false), now = useNow(), skin = useSkin();
  // The family hears about changes once, when this page closes.
  const before = useRef(me);
  useEffect(() => { const old = before.current; return () => { const now = get().me; if (now !== old && now.id === old.id) void updateMe(); }; }, []);
  const times = ["Mornings", "Evenings", "Weekends"];
  return (
    <Page head={<Head title="Profile and settings" />}>
      <LinearGradient colors={["#D42F6B", "#B01E57"]} start={{ x: 0, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ marginTop: 10, borderRadius: 26, paddingTop: 36, overflow: "hidden", boxShadow: "0 12px 24px rgba(138,31,74,0.28)" }}>
        <View style={{ position: "absolute", top: 13, alignSelf: "center", width: 54, height: 10, borderRadius: 5, backgroundColor: "#FFD9E6", boxShadow: "inset 0 2px 3px #6B1538" }} />
        <View style={{ flexDirection: "row", gap: 16, alignItems: "center", paddingHorizontal: 18 }}>
          <Face id={me.face} size={92} free={free > now} ring={3} />
          <View style={{ flex: 1 }}><T s={28} w={700} c="#FFFFFF" numberOfLines={1}>{me.name.trim() || "You"}</T><T c="#FFFFFF" style={{ marginTop: 3 }}>Reporter for your family's station</T></View>
        </View>
        <View style={{ flexDirection: "row", justifyContent: "space-between", backgroundColor: C.yellow, marginTop: 18, paddingVertical: 9, paddingHorizontal: 18 }}><T s={14} w={600}>Ghar FM</T><T s={14} w={600}>Listens in {LANGS[me.lang].name}</T></View>
      </LinearGradient>
      <View style={{ gap: 22, marginTop: 22 }}>
        <View style={{ gap: 7 }}><T w={600}>Your family calls you</T><Field accessibilityLabel="Your family calls you" value={me.name} onChangeText={(name) => setMe({ name })} maxLength={14} style={{ height: 50 }} /></View>
        <View style={{ gap: 7 }}><T w={600}>Your face</T><Faces on={me.face} onPick={(face) => setMe({ face })} /></View>
        <View style={{ gap: 7 }}>
          <T w={600}>Your player</T>
          <Press onPress={() => router.push("/player")} accessibilityLabel={`Your player: ${skin.name}. Choose another`}>
            <Card style={{ flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 }}><Art name={`${skin.id}-thumb`} style={{ width: 66, height: 66 * (410 / 378) }} /><View style={{ flex: 1 }}><T w={600}>{skin.name}</T><T c={C.grey}>Choose from {ALL.length} players</T></View><Icon name="next" size={18} color={C.grey} /></Card>
          </Press>
        </View>
        <View style={{ gap: 7 }}><T w={600}>You listen in</T><Chips raw options={LANG_CODES.map((value) => ({ value, label: LANGS[value].own }))} on={[me.lang]} onPick={(lang) => setMe({ lang })} /></View>
        <View style={{ gap: 7 }}><T w={600}>Read my words in</T><Chips options={[{ value: "female" as Gender, label: "A woman's voice" }, { value: "male" as Gender, label: "A man's voice" }]} on={[me.gender]} onPick={(gender) => setMe({ gender })} /></View>
        <View style={{ gap: 7 }}>
          <T w={600}>Good times to call you</T><T c={C.grey}>Your family sees this when you say you're free.</T>
          <Chips many options={times.map((value) => ({ value, label: value }))} on={me.times} onPick={(t) => setMe({ times: me.times.includes(t) ? me.times.filter((x) => x !== t) : times.filter((x) => x === t || me.times.includes(x)) })} />
        </View>
        <Press onPress={() => router.push("/cowork")} accessibilityLabel="Plan calls with Cowork">
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Icon name="calendar" size={24} color={C.deep} /><View style={{ flex: 1 }}><T w={600}>Plan calls with Cowork</T><T c={C.grey}>Give a call home a place in your calendar</T></View><Icon name="next" size={18} color={C.grey} /></Card>
        </Press>
        <Press onPress={() => router.push("/privacy")} accessibilityLabel="Private to your family">
          <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Icon name="lock" size={24} color={C.deep} /><View style={{ flex: 1 }}><T w={600}>Private to your family</T><T c={C.grey}>See what we can and can't open</T></View><Icon name="next" size={18} color={C.grey} /></Card>
        </Press>
        <Swap glass id={leaving ? "sure" : "leave"}>
          {leaving ? (
            <View style={{ gap: 10 }}><T c={C.grey}>{me.demo ? "You can open the demo again at any time." : "To sign in again you need the family code. It is under Family, then Invite, so save it first."}</T><View style={{ flexDirection: "row", gap: 10 }}><Btn tone="light" label="Stay" style={{ flex: 1 }} onPress={() => setLeaving(false)} /><Btn tone="red" label={me.demo ? "Leave the demo" : "Sign out"} style={{ flex: 1.4 }} onPress={() => { void leaveFamily().then(() => { if (router.canDismiss()) router.dismissAll(); router.replace("/"); }); }} /></View></View>
          ) : <Btn tone="warn" label={me.demo ? "Leave the demo" : "Sign out"} onPress={() => setLeaving(true)} />}
        </Swap>
      </View>
    </Page>
  );
}
