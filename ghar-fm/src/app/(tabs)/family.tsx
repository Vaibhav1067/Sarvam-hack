import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { View } from "react-native";
import { SAMPLE_SHOW, type FaceId } from "../../lib/family";
import { languageName } from "../../lib/languages";
import { needsCall, refresh, setFree, useStore } from "../../lib/store";
import { callFrom, faceFor } from "../../ui/askcard";
import { Face } from "../../ui/face";
import { Icon } from "../../ui/icons";
import { Btn, Card, Cols, Come, Page, Press, Problem, Switch, T } from "../../ui/kit";
import { C, useScreen } from "../../ui/theme";
import { Spot } from "../../tour/spot";
import { tr } from "../../lib/words";

type Row = { id: string; name: string; face: FaceId; about: string; free?: boolean; call?: () => void };

export default function Family() {
  const me = useStore((s) => s.me), free = useStore((s) => s.free), notes = useStore((s) => s.notes), relatives = useStore((s) => s.relatives), presence = useStore((s) => s.presence);
  const { wide, full } = useScreen(), [problem, setProblem] = useState(false), [now, setNow] = useState(() => Date.now());
  useFocusEffect(useCallback(() => {
    void refresh();
    const timer = setInterval(() => { setNow(Date.now()); void refresh(); }, 20_000);
    return () => clearInterval(timer);
  }, []));
  const mine = free > now, turn = () => { setProblem(false); setNow(Date.now()); setFree(!mine).catch(() => setProblem(true)); };
  const call = (name: string, face: FaceId, reason: string, phone?: string) => () => router.push({ pathname: "/call", params: { name, face, reason, phone: phone ?? "", question: "How was your day?" } });
  const phoneOf = (name: string) => relatives.find((r) => r.name.toLowerCase() === name.toLowerCase())?.phone;

  const rows = new Map<string, Row>();
  for (const p of presence) if (p.by !== me.id) {
    const on = p.until > now, about = on ? "Free now" : p.times.length ? `Good times: ${me.lang === "en-IN" ? p.times.join(", ").toLowerCase() : p.times.map(tr).join(", ")}` : "On your station";
    rows.set(p.name.toLowerCase(), { id: p.by, name: p.name, face: faceFor(p.name), about, free: on, call: call(p.name, faceFor(p.name), about, phoneOf(p.name)) });
  }
  for (const n of notes) if (n.by !== me.id && !rows.has(n.name.toLowerCase())) rows.set(n.name.toLowerCase(), { id: n.by, name: n.name, face: faceFor(n.name), about: `Sent a note in ${languageName(n.spoken)}`, call: call(n.name, faceFor(n.name), "Sent you a voice note", phoneOf(n.name)) });
  for (const r of relatives) if (!rows.has(r.name.toLowerCase())) rows.set(r.name.toLowerCase(), { id: r.id, name: r.name, face: faceFor(r.name), about: "By normal phone call", call: call(r.name, faceFor(r.name), "By normal phone call", r.phone) });
  for (const n of needsCall(notes, me.id, now)) { const row = rows.get(n.name.toLowerCase()); if (row) row.about = "Their note sounded serious. Call today."; }
  const samples: Row[] = [
    { id: "s1", name: "Dadi", face: "dadi", about: "Free now, having tea", free: true, call: () => callFrom(SAMPLE_SHOW) },
    { id: "s2", name: "Kavin", face: "kavin", about: "Exam on Friday, wish him luck" },
    { id: "s3", name: "Rupa Mashi", face: "rupa", about: "Good times: evenings" },
    { id: "s4", name: "Ravi Chacha", face: "ravi", about: "Quiet for two weeks" },
  ];
  const list = (people: Row[], from: number) => people.map((p, i) => (
    <Come key={p.id} i={i + from}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 80, borderBottomWidth: i === people.length - 1 ? 0 : 1, borderColor: C.line }}>
        <Face id={p.face} size={52} free={p.free} />
        <View style={{ flex: 1 }}><T s={17} w={600}>{p.name}</T><T c={C.grey}>{p.about}</T></View>
        {p.call ? <Btn small tone="call" icon="call" label="Call" accessibilityLabel={`Call ${p.name}`} onPress={p.call} /> : null}
      </View>
    </Come>
  ));
  const top = <View style={{ flexDirection: "row", alignItems: "center" }}><T s={wide ? 32 : 28} w={700} style={{ flex: 1 }} accessibilityRole="header">Family</T><Btn small tone="light" label={me.demo ? "Sign up" : "Invite"} onPress={() => router.push(me.demo ? "/join" : "/invite")} /></View>;
  const mineCard = (
    <>
      <Press style={{ marginTop: 14 }} accessibilityRole="switch" accessibilityState={{ checked: mine }} aria-checked={mine} accessibilityLabel="Free to talk" onPress={turn}>
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Face id={me.face} size={48} free={mine} />
          <View style={{ flex: 1 }}><T s={17} w={600}>{mine ? "You're free to talk" : "Free to talk?"}</T><T c={C.grey}>{mine ? "Your family sees this for 30 minutes" : "Tap to let your family know"}</T></View>
          <Switch on={mine} label="Free to talk" onChange={turn} />
        </Card>
      </Press>
      {problem ? <View style={{ marginTop: 12 }}><Problem>Your family was not told. Check the internet and try again.</Problem></View> : null}
    </>
  );
  const people = (
    <>
      {rows.size ? <View style={{ marginTop: 10 }}>{list([...rows.values()], 0)}</View> : null}
      <T s={rows.size ? 16 : 15} w={rows.size ? 600 : 400} c={rows.size ? C.ink : C.grey} style={{ marginTop: rows.size ? 18 : 16 }}>{rows.size ? "The sample family" : me.demo ? "This is the demo family. Sign up to start your own." : "These four are a sample. Invite your own family to see them here."}</T>
      {list(samples, rows.size)}
    </>
  );
  const more = (
    <>
      <Press style={{ marginTop: 14 }} onPress={() => router.push("/wish")} accessibilityLabel="Send a video wish">
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Icon name="video" size={24} color={C.deep} /><View style={{ flex: 1 }}><T w={600}>Send a video wish</T><T c={C.grey}>You speak your language, they hear theirs</T></View><Icon name="next" size={18} color={C.grey} /></Card>
      </Press>
      <Press style={{ marginTop: 14 }} onPress={() => router.push("/privacy")} accessibilityLabel="How your recordings are kept private">
        <Card style={{ flexDirection: "row", alignItems: "center", gap: 12 }}><Icon name="lock" size={24} color={C.deep} /><T w={600} style={{ flex: 1 }}>How your recordings are kept private</T><Icon name="next" size={18} color={C.grey} /></Card>
      </Press>
    </>
  );
  if (wide) return <Page tab span={full}>{top}<Cols first={people} second={<><Spot id="invite" style={{ marginTop: 12 }}>{mineCard}</Spot>{more}</>} /></Page>;
  return <Page tab><Spot id="invite">{top}{mineCard}</Spot>{people}{more}</Page>;
}
