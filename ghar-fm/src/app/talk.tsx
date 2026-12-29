import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { toBase64 } from "../lib/bytes";
import { feel } from "../lib/feel";
import { pending } from "../lib/pending";
import { useSound } from "../lib/player";
import { pass, useStore } from "../lib/store";
import { useTalk } from "../lib/talk";
import { tr } from "../lib/words";
import { Icon, type IconName } from "../ui/icons";
import { Btn, Card, Dots, Head, Page, Press, Problem, Swap, T } from "../ui/kit";
import { C } from "../ui/theme";
import { Spot } from "../tour/spot";

/**
 * For whoever freezes in front of a microphone: the host asks, listens, asks once more, and says goodbye.
 * What comes out is an ordinary voice note, in the person's own voice, and it goes the same way as every other one.
 */
export default function TalkToHost() {
  const { prompt } = useLocalSearchParams<{ prompt?: string }>(), me = useStore((s) => s.me), talk = useTalk(), sound = useSound(), wide = useRef(0);
  const { state, who, lines, take } = talk, question = prompt || "What did you cook today?", live = state === "live", busy = state === "ringing" || state === "packing";
  const begin = async () => { feel.tap(); sound.stop(); await talk.start({ name: me.name || "friend", lang: me.lang, question: tr(question), family: await pass() }); };
  const send = () => { if (!take) return; sound.stop(); pending.now = { ...take, prompt: question }; router.replace("/sent"); };
  useEffect(() => { if (state === "done") feel.good(); if (state === "ringing") wide.current++; }, [state]);

  const big: { icon: IconName; color: string; label: string; about: string } = !live && !busy
    ? { icon: "call", color: C.call, label: state === "done" ? "Talk again" : "Press and talk", about: "About a minute. Speak any language, as you would at home." }
    : state === "ringing" ? { icon: "call", color: C.ink, label: "The host is picking up", about: "This takes a few seconds." }
      : state === "packing" ? { icon: "check", color: C.ink, label: "Winding the tape", about: "One moment." }
        : who === "host" ? { icon: "speaker", color: C.ink, label: "The host is speaking", about: "You can answer as soon as it stops." }
          : { icon: "mic", color: C.deep, label: "Your turn", about: "Take your time. The host waits for you." };
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: 1 + talk.level.value * 0.24 }], opacity: 0.25 + talk.level.value * 0.5 }));
  const face = <View style={{ width: 148, height: 148, borderRadius: 74, alignItems: "center", justifyContent: "center", backgroundColor: big.color, boxShadow: "inset 0 3px 2px rgba(255,255,255,0.35), 0 10px 26px rgba(74,16,43,0.3)" }}>{busy ? <Dots color="#FFFFFF" /> : <Icon name={big.icon} size={62} color="#FFFFFF" />}</View>;

  return (
    <Page head={<Head title="Talk to the host" />}>
      {state === "done" ? (
        <Card style={{ marginTop: 14, gap: 12 }}>
          {take ? (
            <>
              <View><T s={23} w={700} style={{ lineHeight: 31 }}>{`${Math.max(1, Math.round(take.secs))} seconds, in your own voice`}</T><T s={16} c={C.grey} style={{ marginTop: 4, lineHeight: 23 }}>Only your own words are on the tape, without the host.</T></View>
              <Btn tone="call" icon="check" label="Put it in the show" onPress={send} />
              <Btn tone="light" icon={sound.on === null ? "play" : "pause"} label={sound.on === null ? "Listen first" : "Pause"} onPress={() => sound.toggle(`talk-${wide.current}`, { text: "", secs: take.secs, src: toBase64(take.bytes), type: take.type })} />
            </>
          ) : (
            <>
              <View><T s={23} w={700} style={{ lineHeight: 31 }}>There was no story in it</T><T s={16} c={C.grey} style={{ marginTop: 4, lineHeight: 23 }}>The host did not hear enough for the show. Try again, or record it yourself.</T></View>
              <Btn tone="light" icon="mic" label="Record it myself" onPress={() => router.replace({ pathname: "/record", params: prompt ? { prompt } : {} })} />
            </>
          )}
        </Card>
      ) : (
        <Card style={{ marginTop: 14 }}><T s={16} c={C.grey}>The host will ask</T><T s={23} w={700} style={{ marginTop: 3, lineHeight: 32 }}>{question}</T></Card>
      )}
      <Spot id="talk" style={{ alignItems: "center", gap: 10, marginTop: 24 }}>
        <View style={{ width: 184, height: 184, alignItems: "center", justifyContent: "center" }}>
          <Animated.View style={[{ position: "absolute", width: 160, height: 160, borderRadius: 80, backgroundColor: "#FF9DBE" }, ring]} />
          {live || busy ? face : <Press radius={74} onPress={() => void begin()} accessibilityLabel={big.label}>{face}</Press>}
        </View>
        <View accessibilityLiveRegion="polite" style={{ alignItems: "center", gap: 4 }}><T s={24} w={700} style={{ textAlign: "center", lineHeight: 33 }}>{big.label}</T><T s={16} c={C.grey} style={{ textAlign: "center", lineHeight: 23 }}>{big.about}</T></View>
        {live || state === "ringing" ? <Btn tone="red" icon="stop" label="End the talk" style={{ alignSelf: "stretch", marginTop: 8 }} onPress={talk.stop} /> : null}
      </Spot>
      {talk.problem ? <View style={{ marginTop: 16 }}><Problem>{talk.problem}</Problem></View> : null}
      {live && lines.length ? (
        <Swap glass id="lines" style={{ marginTop: 18 }}>
          <View style={{ gap: 12 }}>{lines.slice(-3).map(({ who: by, text }, i) => <View key={`${lines.length}-${i}`}><T s={14} w={600} c={by === "me" ? C.deep : C.grey}>{by === "me" ? "You" : "The host"}</T><T raw s={17} style={{ lineHeight: 25 }}>{text}</T></View>)}</View>
        </Swap>
      ) : null}
      {state === "idle" || state === "done" ? <View style={{ marginTop: 24, gap: 4, paddingHorizontal: 12 }}><T s={14} c={C.grey} style={{ lineHeight: 21, textAlign: "center" }}>The host is an AI, made with Sarvam Voice Agents.</T><T s={14} c={C.grey} style={{ lineHeight: 21, textAlign: "center" }}>Sarvam keeps the sound and the words of this talk in our account. Nothing goes in the show until you say so.</T></View> : null}
    </Page>
  );
}
