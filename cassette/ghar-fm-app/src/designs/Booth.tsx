/**
 * Booth. Painted like the yellow phone booths every Indian street had. Made for Dadi first:
 * one thing on each screen, letters she can read without glasses, in English or in Hindi.
 */
import { useMemo, useState } from "react";
import { View, type ViewStyle } from "react-native";
import { CALL, LANGUAGE, PROMPT, segmentsFor } from "../show/family";
import { useRecorder, useShow, useTalk, type Show } from "../show/hooks";
import { Icon, Tap, WIDE, Words, makeSay, type DesignProps, type IconName, type Screen } from "../ui/kit";

const c = {
  yellow: "#FFD21F",
  ink: "#17130A",
  blue: "#143FA6",
  red: "#C9201A",
  dark: "#7D100C",
  white: "#FFFFFF",
  green: "#0A6B3A",
};

const Say = makeSay(
  {
    en: { text: "Mukta_600SemiBold", bold: "Khand_700Bold" },
    hi: { text: "Mukta_600SemiBold", bold: "Khand_700Bold" },
    ta: { text: "MuktaMalar_600SemiBold", bold: "MuktaMalar_600SemiBold" },
    bn: { text: "HindSiliguri_700Bold", bold: "HindSiliguri_700Bold" },
    te: { text: "AnekTelugu_700Bold", bold: "AnekTelugu_700Bold" },
  },
  c.ink,
);

type Tongue = "en" | "hi";
const WORDS = {
  en: {
    other: "हिन्दी", listen: "Listen", listenTo: "3 voices from home, 1 minute",
    speak: "Speak", speakTo: "Nobody has heard you this week", spoke: "You spoke today",
    call: "Call", callTo: "Rupa Mashi is having tea alone",
    back: "Back", own: "Own voice, in", same: "Now in English", host: "Ghar FM",
    play: "Play", pause: "Stop", tap: "Tap here and speak", stop: "Tap here to stop", secs: "seconds left",
    any: "Any language is fine.",
    good: "Shall I send it?", send: "Yes, send", again: "Say it again", sent: "Sent", heard: "Everyone will hear you.",
    hear: "Listen now", callNow: "Call", reason: CALL.reason, talked: "Did you talk?", yes: "Yes", no: "Not yet",
    sample: "Sample family. Nothing was dialled.", lovely: "Lovely!", count: "4 calls home this week",
    rupa: "Rupa Mashi", asha: "Dadi", kavin: "Kavin", home: "Go back", later: "The call button stays here for you.",
  },
  hi: {
    other: "English", listen: "सुनिए", listenTo: "घर की 3 आवाज़ें, 1 मिनट",
    speak: "बोलिए", speakTo: "इस हफ़्ते आपकी आवाज़ नहीं आई", spoke: "आज आपने बात की",
    call: "फ़ोन", callTo: "रूपा मौसी अकेली चाय पी रही हैं",
    back: "वापस", own: "अपनी आवाज़,", same: "अब हिन्दी में", host: "घर एफएम",
    play: "चलाइए", pause: "रोकिए", tap: "यहाँ दबाकर बोलिए", stop: "रोकने के लिए दबाइए", secs: "सेकंड बाकी",
    any: "किसी भी भाषा में बोलिए।",
    good: "भेज दूँ?", send: "हाँ, भेजिए", again: "फिर से बोलिए", sent: "भेज दिया", heard: "अब सब आपको सुनेंगे।",
    hear: "अभी सुनिए", callNow: "फ़ोन कीजिए", reason: "वे आज अकेली चाय पी रही हैं। दस मिनट उनसे बात कीजिए।",
    talked: "क्या बात हुई?", yes: "हाँ", no: "अभी नहीं",
    sample: "यह नमूना परिवार है। कोई फ़ोन नहीं लगाया गया।", lovely: "बहुत अच्छा!", count: "इस हफ़्ते घर 4 फ़ोन हुए",
    rupa: "रूपा मौसी", asha: "दादी", kavin: "कविन", home: "वापस जाइए", later: "फ़ोन का बटन यहीं रहेगा।",
  },
} as const;
const LANGUAGE_HI: Record<string, string> = { hi: "हिन्दी", ta: "तमिल", bn: "बांग्ला", en: "अंग्रेज़ी", te: "तेलुगु" };

export function Booth({ start, width, height, top, bottom, held }: DesignProps) {
  const [screen, setScreen] = useState<Screen>(start);
  const [tongue, setTongue] = useState<Tongue>("en");
  const [spoke, setSpoke] = useState(false);
  // A new language is a new show, so the player starts afresh.
  return (
    <View style={{ width, height, backgroundColor: c.yellow }}>
      <Inside key={tongue} {...{ screen, setScreen, tongue, setTongue, width, height, top, bottom, held, spoke }} onSent={() => setSpoke(true)} first={start} />
    </View>
  );
}

type InsideProps = Omit<DesignProps, "start" | "scale"> & {
  first: Screen;
  screen: Screen;
  setScreen: (to: Screen) => void;
  tongue: Tongue;
  setTongue: (to: Tongue) => void;
  spoke: boolean;
  onSent: () => void;
};

function Inside({ first, screen, setScreen, tongue, setTongue, width, height, top, bottom, held, spoke, onSent }: InsideProps) {
  const segments = useMemo(() => segmentsFor(tongue), [tongue]);
  const show = useShow(segments, first === "listen" ? 2 : 0, () => setScreen("call"));
  const t = WORDS[tongue];
  const wide = width >= WIDE;
  const go = (to: Screen) => {
    if (to !== "listen") show.pause();
    setScreen(to);
  };

  const sign = (
    <View style={{ height: wide ? 88 : 72, flexDirection: "row", alignItems: "center", paddingHorizontal: wide ? 28 : 16, gap: 10 }}>
      {screen === "home" ? (
        <Say h={1} lang={tongue} bold size={wide ? 58 : 46} lead={1.25} style={{ flex: 1 }}>
          {t.host}
        </Say>
      ) : (
        <View style={{ flex: 1, flexDirection: "row" }}>
          <Tap
            label={t.back}
            onPress={() => go("home")}
            style={{ height: 52, paddingLeft: 10, paddingRight: 18, gap: 6, borderRadius: 10, backgroundColor: c.ink, flexDirection: "row", alignItems: "center" }}
          >
            <Icon name="back" size={28} color={c.yellow} />
            <Say lang={tongue} bold size={26} lead={1.3} color={c.yellow}>
              {t.back}
            </Say>
          </Tap>
        </View>
      )}
      <Tap
        label={tongue === "en" ? "हिन्दी में दिखाइए" : "Show this in English"}
        onPress={() => setTongue(tongue === "en" ? "hi" : "en")}
        style={{ height: 52, paddingHorizontal: 16, borderRadius: 10, borderWidth: 3, borderColor: c.ink, justifyContent: "center" }}
      >
        <Say lang={tongue === "en" ? "hi" : "en"} bold size={24} lead={1.3}>
          {t.other}
        </Say>
      </Tap>
    </View>
  );

  const gap = 10;
  return (
    <View style={{ flex: 1, paddingTop: top, paddingBottom: bottom + gap }}>
      {sign}
      <View style={{ flex: 1, paddingHorizontal: gap }}>
        {screen === "home" ? (
          <View style={{ flex: 1, flexDirection: wide ? "row" : "column", gap }}>
            <Board {...{ tongue, wide }} color={c.blue} word={t.listen} under={t.listenTo} icon="play" onPress={() => { show.jump(0); go("listen"); }} />
            <Board {...{ tongue, wide }} color={c.red} word={t.speak} under={spoke ? t.spoke : t.speakTo} icon="mic" onPress={() => go("record")} />
            <Board {...{ tongue, wide }} color={c.white} word={t.call} under={t.callTo} icon="phone" onPress={() => go("call")} />
          </View>
        ) : screen === "listen" ? (
          <Listen {...{ show, tongue, wide }} />
        ) : screen === "record" ? (
          <Speak tongue={tongue} onSent={onSent} held={!!held} wide={wide} room={height} listen={() => { show.jump(0); go("listen"); }} />
        ) : (
          <Phone tongue={tongue} wide={wide} home={() => go("home")} />
        )}
      </View>
    </View>
  );
}

/** Sign painters shade every letter down and to the right. */
const shade = (color: string) => ({ textShadowColor: color, textShadowOffset: { width: 4, height: 4 }, textShadowRadius: 1 });
/** ...and run a thin line just inside the edge of the board. */
const Keyline = ({ color }: { color: string }) => (
  <View aria-hidden pointerEvents="none" style={{ position: "absolute", top: 8, left: 8, right: 8, bottom: 8, borderWidth: 2.5, borderColor: color, borderRadius: 9 }} />
);
const board: ViewStyle = { borderRadius: 16, overflow: "hidden" };

type BoardProps = { color: string; word: string; under: string; icon: IconName; tongue: Tongue; wide: boolean; onPress: () => void };
function Board({ color, word, under, icon, tongue, wide, onPress }: BoardProps) {
  const paper = color === c.white;
  const line = paper ? c.red : c.yellow;
  return (
    <Tap label={`${word}. ${under}`} onPress={onPress} style={[board, { flex: 1, backgroundColor: color, padding: 24, paddingBottom: wide ? 28 : 24, justifyContent: wide ? "flex-end" : "center" }]}>
      <Keyline color={line} />
      <View style={{ position: "absolute", right: 26, top: wide ? 40 : 34 }}>
        <Icon name={icon} size={wide ? 132 : 84} color={paper ? c.red : c.yellow} />
      </View>
      <Say lang={tongue} bold size={tongue === "hi" ? (wide ? 104 : 74) : wide ? 146 : 96} lead={tongue === "hi" ? 1.35 : 1} color={paper ? c.ink : c.white} style={shade(paper ? c.yellow : c.ink)}>
        {word}
      </Say>
      <Say lang={tongue} size={wide ? 25 : 21} lead={1.35} color={paper ? c.ink : c.white} style={{ paddingRight: 8, minHeight: wide ? 68 : 0 }}>
        {under}
      </Say>
    </Tap>
  );
}

function Listen({ show, tongue, wide }: { show: Show; tongue: Tongue; wide: boolean }) {
  const t = WORDS[tongue];
  const { segment } = show;
  const speaking = segment.kind === "real" || segment.kind === "yours";
  const spoken = LANGUAGE[segment.lang];
  const name = speaking ? t[segment.who!] : t.host;
  const under =
    segment.kind === "real"
      ? `${t.own} ${tongue === "hi" ? LANGUAGE_HI[segment.lang] : spoken.english}`
      : segment.kind === "yours"
        ? t.same
        : "";
  return (
    <View style={{ flex: 1, flexDirection: wide ? "row" : "column", gap: 10 }}>
      <View style={[board, { flex: 1, backgroundColor: c.blue, padding: 26, justifyContent: "center" }]}>
        <Keyline color={c.yellow} />
        <Say h={1} lang={tongue} bold size={tongue === "hi" ? 72 : 92} lead={tongue === "hi" ? 1.35 : 1} color={c.yellow} style={shade(c.ink)}>
          {name}
        </Say>
        {under ? (
          <Say lang={tongue} size={23} color={c.white}>
            {under}
          </Say>
        ) : null}
        <Say lang={segment.lang} size={wide ? 38 : 30} lead={segment.lang === "en" ? 1.25 : 1.5} color={c.white} style={{ marginTop: 14 }}>
          <Words text={segment.text} into={show.into} on={c.white} off="#A9BEF2" />
        </Say>
      </View>
      <View style={{ width: wide ? 380 : undefined, gap: 10 }}>
        <View aria-hidden style={{ height: 18, borderRadius: 9, backgroundColor: c.white, overflow: "hidden", borderWidth: 3, borderColor: c.ink }}>
          <View style={{ height: 18, width: `${Math.round(show.done * 100)}%`, backgroundColor: c.red }} />
        </View>
        <Tap label={show.playing ? t.pause : t.play} onPress={show.toggle} style={[board, { height: wide ? undefined : 152, flex: wide ? 1 : undefined, backgroundColor: c.ink, alignItems: "center", justifyContent: "center", flexDirection: "row", gap: 18 }]}>
          <Keyline color={c.yellow} />
          <Icon name={show.playing ? "pause" : "play"} size={72} color={c.yellow} />
          <Say lang={tongue} bold size={tongue === "hi" ? 48 : 62} lead={1.3} color={c.yellow}>
            {show.playing ? t.pause : t.play}
          </Say>
        </Tap>
        <View style={{ flexDirection: "row", gap: 10, height: 84 }}>
          {(["prev", "next"] as const).map((way) => (
            <Tap key={way} label={way === "prev" ? "Back a little" : "Next voice"} onPress={show[way]} style={[board, { flex: 1, backgroundColor: c.white, alignItems: "center", justifyContent: "center" }]}>
              <Icon name={way} size={44} color={c.ink} />
            </Tap>
          ))}
        </View>
      </View>
    </View>
  );
}

function Speak({ tongue, held, wide, room, listen, onSent }: { tongue: Tongue; onSent: () => void; held: boolean; wide: boolean; room: number; listen: () => void }) {
  const t = WORDS[tongue];
  const rec = useRecorder(held, onSent);
  if (rec.state === "review" || rec.state === "sent") {
    const sent = rec.state === "sent";
    return (
      <View style={{ flex: 1, gap: 10 }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 10 }}>
          <Say h={1} lang={tongue} bold size={tongue === "hi" ? 50 : 62} lead={tongue === "hi" ? 1.35 : 1.05}>
            {sent ? t.sent : t.good}
          </Say>
          {sent ? (
            <Say lang={tongue} size={24}>
              {t.heard}
            </Say>
          ) : null}
        </View>
        <View style={{ flex: 1, flexDirection: wide ? "row" : "column", gap: 10 }}>
          {sent ? (
            <Big tongue={tongue} color={c.blue} icon="play" word={t.hear} onPress={listen} />
          ) : (
            <>
              <Big tongue={tongue} color={c.green} icon="check" word={t.send} onPress={rec.send} />
              <Big tongue={tongue} color={c.white} icon="again" word={t.again} onPress={rec.start} />
            </>
          )}
        </View>
      </View>
    );
  }
  const on = rec.state === "recording";
  return (
    <Tap label={on ? t.stop : t.tap} onPress={on ? rec.stop : rec.start} style={[board, { flex: 1, backgroundColor: on ? c.dark : c.red }]} pressed={{ opacity: 0.92 }}>
      {/* The red drains away as the time runs out. */}
      {on ? <View aria-hidden style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${Math.round((1 - rec.used) * 100)}%`, backgroundColor: c.red }} /> : null}
      <Keyline color={c.yellow} />
      <View style={{ flex: 1, padding: 28, justifyContent: "space-between" }}>
        <Say h={1} lang={tongue} bold size={tongue === "hi" ? 46 : 52} lead={tongue === "hi" ? 1.35 : 1.05} color={c.white}>
          {PROMPT[tongue]}
        </Say>
        <View style={{ alignItems: "center" }}>
          {on ? (
            <>
              <Say bold size={room < 780 ? 200 : 264} lead={0.92} color={c.yellow} style={shade(c.ink)}>
                {rec.left}
              </Say>
              <Say lang={tongue} size={26} color={c.white}>
                {t.secs}
              </Say>
            </>
          ) : (
            <Icon name="mic" size={230} color={c.yellow} />
          )}
        </View>
        <View>
          <Say lang={tongue} bold size={tongue === "hi" ? 36 : 44} lead={1.3} color={c.yellow} center>
            {on ? t.stop : t.tap}
          </Say>
          <Say lang={tongue} size={22} color={c.white} center>
            {t.any}
          </Say>
        </View>
      </View>
    </Tap>
  );
}

function Phone({ tongue, wide, home }: { tongue: Tongue; wide: boolean; home: () => void }) {
  const t = WORDS[tongue];
  const { talk, call, yes, later } = useTalk();
  const asking = talk === "called";
  const title = asking ? t.talked : talk === "yes" ? t.lovely : t.rupa;
  const under = asking ? t.sample : talk === "yes" ? t.count : talk === "later" ? t.later : t.reason;
  return (
    <View style={{ flex: 1, flexDirection: wide ? "row" : "column", gap: 10 }}>
      <View style={{ flex: wide ? 1 : undefined, padding: 10, justifyContent: "center" }}>
        <Say h={1} lang={tongue} bold size={tongue === "hi" ? 66 : 82} lead={tongue === "hi" ? 1.35 : 1}>
          {title}
        </Say>
        <Say lang={tongue} size={27} lead={1.35} style={{ marginTop: 8 }}>
          {under}
        </Say>
      </View>
      <View style={{ flex: 1, gap: 10 }}>
        {asking ? (
          <>
            <Big tongue={tongue} color={c.green} icon="check" word={t.yes} onPress={yes} />
            <Big tongue={tongue} color={c.white} icon="again" word={t.no} onPress={later} />
          </>
        ) : talk === "yes" ? (
          <Big tongue={tongue} color={c.blue} icon="back" word={t.home} onPress={home} />
        ) : (
          <Big tongue={tongue} color={c.green} icon="phone" word={t.callNow} onPress={call} tall />
        )}
      </View>
    </View>
  );
}

function Big({ color, icon, word, tongue, tall, onPress }: { color: string; icon: IconName; word: string; tongue: Tongue; tall?: boolean; onPress: () => void }) {
  const paper = color === c.white;
  const ink = paper ? c.ink : c.white;
  return (
    <Tap
      label={word}
      onPress={onPress}
      style={[board, { flex: 1, backgroundColor: color, alignItems: "center", justifyContent: "center", flexDirection: tall ? "column" : "row", gap: 16, padding: 20 }]}
    >
      <Keyline color={paper ? c.red : c.yellow} />
      <Icon name={icon} size={tall ? 168 : 72} color={paper ? c.red : c.yellow} />
      <Say lang={tongue} bold size={tongue === "hi" ? 48 : tall ? 84 : 56} lead={tongue === "hi" ? 1.35 : 1.05} color={ink} style={{ flexShrink: 1 }}>
        {word}
      </Say>
    </Tap>
  );
}
