/**
 * Overlap. The look Ghar FM already has, taken further. Everyone is a circle in one ink, and
 * yellow is always you. Whoever has spoken touches your show. Where circles overlap, you
 * understand each other.
 */
import { useMemo, useState, type ReactNode } from "react";
import { Animated, View, type ViewStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { CALL, FAMILY, LANGUAGE, MEMBERS, NOTES, PROMPT, SHOW, clock, segmentsFor, type MemberId } from "../show/family";
import { useGlide, useRecorder, useShow, useTalk, type Show } from "../show/hooks";
import { Icon, Tap, WIDE, Words, makeSay, type DesignProps, type IconName, type Screen } from "../ui/kit";

const c = {
  paper: "#FFFFFF",
  ink: "#3B0A45",
  soft: "#6F4A78",
  faint: "#977B9F",
  line: "#E5D8E9",
  yours: "#FFC928",
  call: "#0B7A43",
};
const COLOUR: Record<MemberId, string> = { asha: "#FF5C9A", kavin: "#FF8A3D", rupa: "#3CCB7F", ravi: "#DD8BFF", meera: c.yours };

const Say = makeSay(
  {
    en: { text: "Mukta_400Regular", bold: "Mukta_600SemiBold" },
    hi: { text: "AnekDevanagari_700Bold", bold: "AnekDevanagari_700Bold" },
    ta: { text: "AnekTamil_700Bold", bold: "AnekTamil_700Bold" },
    bn: { text: "AnekBangla_700Bold", bold: "AnekBangla_700Bold" },
    te: { text: "AnekTelugu_700Bold", bold: "AnekTelugu_700Bold" },
  },
  c.ink,
);
const HEAD = "AnekLatin_800ExtraBold";
const MID = "AnekLatin_600SemiBold";
const faceOf = (id: MemberId) => (MEMBERS[id].lang === "en" ? HEAD : undefined);

/** Two inks printed one over the other. */
const ink: ViewStyle = { mixBlendMode: "multiply" };

export function Overlap({ start, width, height, top, bottom, held }: DesignProps) {
  const [screen, setScreen] = useState<Screen>(start);
  const [spoke, setSpoke] = useState(false);
  const segments = useMemo(() => segmentsFor("en"), []);
  const show = useShow(segments, start === "listen" ? 3 : 0, () => setScreen("call"));
  const wide = width >= WIDE;
  const go = (to: Screen) => {
    if (to !== "listen") show.pause();
    setScreen(to);
  };
  const hear = (who?: MemberId) => {
    show.jump(who ? segments.findIndex((s) => s.who === who && s.kind === "real") : 0);
    setScreen("listen");
  };
  const common = { width, height, wide, go };
  return (
    <View style={{ width, height, backgroundColor: c.paper, paddingTop: top, paddingBottom: bottom + 12 }}>
      <View style={{ height: 56, flexDirection: "row", alignItems: "center", paddingHorizontal: wide ? 48 : 20 }}>
        {screen === "home" ? (
          <View aria-hidden style={{ flexDirection: "row", marginRight: 10, isolation: "isolate" }}>
            <Disc size={24} color={COLOUR.asha} />
            <Disc size={24} color={c.yours} style={{ marginLeft: -10 }} />
          </View>
        ) : (
          <Tap label="Back to the family" onPress={() => go("home")} style={{ justifyContent: "center" }}>
            <Icon name="back" size={26} color={c.ink} />
          </Tap>
        )}
        <Say face={HEAD} size={23} lead={1.3} style={{ flex: 1 }}>
          Ghar FM
        </Say>
        <Say size={16} color={c.soft}>
          {FAMILY}
        </Say>
      </View>
      {screen === "home" ? <Family {...common} hear={hear} youSpoke={spoke} /> : null}
      {screen === "listen" ? <Listen {...common} show={show} /> : null}
      {screen === "record" ? <Speak {...common} held={!!held} hear={() => hear()} onSent={() => setSpoke(true)} /> : null}
      {screen === "call" ? <Meet {...common} hear={() => hear()} /> : null}
    </View>
  );
}
type Common = { width: number; height: number; wide: boolean; go: (to: Screen) => void };

// ---------------------------------------------------------------------------
// Home
// ---------------------------------------------------------------------------

/** Where each circle sits and how big it is, as shares of the stage's width. */
const PLACES: Record<Exclude<MemberId, "meera">, { x: number; y: number; d: number }> = {
  asha: { x: 0.24, y: 0.21, d: 0.44 },
  kavin: { x: 0.79, y: 0.27, d: 0.38 },
  rupa: { x: 0.27, y: 0.81, d: 0.41 },
  ravi: { x: 0.83, y: 0.86, d: 0.3 },
};

function Family({ width, height, wide, hear, go, youSpoke }: Common & { hear: (who?: MemberId) => void; youSpoke: boolean }) {
  const [asked, setAsked] = useState(false);
  const stage = wide ? Math.min(width * 0.46, height - 130) : Math.min(width, height * 0.47);
  const hub = stage * 0.46;
  const cluster = (
    <View style={{ width: stage, height: stage * 1.04, alignSelf: "center", isolation: "isolate" }}>
      {(Object.keys(PLACES) as (keyof typeof PLACES)[]).map((id) => {
        const { x, y, d } = PLACES[id];
        const size = d * stage;
        const member = MEMBERS[id];
        const spoke = !!member.spoke;
        return (
          <Tap
            key={id}
            label={spoke ? `Hear ${member.relation}. Spoke ${member.spoke} in ${LANGUAGE[member.lang].english}` : `Ask ${member.relation} to speak`}
            onPress={() => (spoke ? hear(id) : setAsked(true))}
            style={[
              { position: "absolute", left: x * stage - size / 2, top: y * stage - size / 2, width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center" },
              spoke ? { backgroundColor: COLOUR[id] } : { borderWidth: 5, borderColor: COLOUR[id] },
              ink,
            ]}
          >
            <View style={{ alignItems: "center", marginTop: id === "rupa" ? size * 0.12 : id === "asha" ? -size * 0.14 : -size * 0.04, marginLeft: id === "asha" || id === "rupa" ? -size * 0.1 : id === "kavin" ? size * 0.12 : 0 }}>
              <Say lang={member.lang} bold size={size * 0.3} lead={1.25} maxFontSizeMultiplier={1}>
                {LANGUAGE[member.lang].letter}
              </Say>
              <Say face={MID} size={spoke ? 17 : 16} lead={1.1} center>
                {member.relation}
              </Say>
            </View>
          </Tap>
        );
      })}
      <Tap
        label="Play today's show"
        onPress={() => hear()}
        style={[{ position: "absolute", left: stage * 0.53 - hub / 2, top: stage * 0.54 - hub / 2, width: hub, height: hub, borderRadius: hub / 2, backgroundColor: c.yours, alignItems: "center", justifyContent: "center" }, ink]}
      >
        <Icon name="play" size={hub * 0.36} color={c.ink} />
        <Say face={HEAD} size={20} lead={1.2} maxFontSizeMultiplier={1}>
          Play
        </Say>
      </Tap>
    </View>
  );
  const words = (
    <View style={{ flex: 1, paddingHorizontal: wide ? 0 : 20, justifyContent: wide ? "center" : "flex-end" }}>
      <Say h={1} face={HEAD} size={wide ? 52 : 31} lead={1.1}>
        {SHOW.title}
      </Say>
      <Say size={wide ? 20 : 18} color={c.soft} style={{ marginTop: 6 }}>
        3 voices, 1 minute, in English
      </Say>
      <View style={{ flex: wide ? undefined : 1, minHeight: 12 }} />
      <View style={{ marginTop: wide ? 36 : 0, paddingTop: 14, borderTopWidth: 2, borderColor: c.line }}>
        <Say size={18} lead={1.35}>
          {asked ? `Ravi Chacha has been asked to speak.${youSpoke ? "" : " Your turn too."}` : youSpoke ? "Only Ravi Chacha has not spoken this week." : "You and Ravi Chacha have not spoken this week."}
        </Say>
        <View style={{ marginTop: 12, alignSelf: wide ? "flex-start" : "stretch" }}>
          <Button icon="mic" label={youSpoke ? "Record another note" : "Record your voice note"} onPress={() => go("record")} />
        </View>
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, flexDirection: wide ? "row" : "column", alignItems: wide ? "center" : "stretch", paddingHorizontal: wide ? 48 : 0, gap: wide ? 48 : 0 }}>
      {cluster}
      {words}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Listen
// ---------------------------------------------------------------------------

function Listen({ width, height, wide, show }: Common & { show: Show }) {
  const { segment } = show;
  const speaking = segment.kind === "real" || segment.kind === "yours";
  const who = speaking ? segment.who! : null;
  const last = [...show.segments.slice(0, show.index + 1)].reverse().find((s) => s.kind === "real")?.who ?? "asha";
  const theirs = who ?? last;
  const stage = wide ? width * 0.42 : width;
  const d = wide ? Math.min(stage * 0.62, height * 0.5) : Math.min(230, height * 0.27);

  // Apart while the host talks, theirs alone for the real voice, and together for the translation.
  const scene = segment.kind === "real" ? 1 : segment.kind === "yours" ? 2 : 0;
  const at = useGlide(scene, 650);
  // On a wide screen whoever is waiting looks in from the left edge of the window.
  const bleed = wide ? 48 : 0;
  const mid = bleed + stage / 2;
  const move = (points: [number, number, number]) => at.interpolate({ inputRange: [0, 1, 2], outputRange: points });

  const circles = (
    <View aria-hidden style={{ width: stage + bleed, marginLeft: -bleed, height: d * 1.06, overflow: "hidden", isolation: "isolate" }}>
      <Animated.View style={[{ position: "absolute", left: move([-d * 0.86, mid - d / 2, mid - d * 0.78]), top: d * 0.03 }, ink]}>
        <Disc size={d} color={COLOUR[theirs]}>
          <Say lang={MEMBERS[theirs].lang} bold size={d * 0.38} lead={1.3} style={{ marginRight: scene === 2 ? d * 0.26 : 0 }}>
            {LANGUAGE[MEMBERS[theirs].lang].letter}
          </Say>
        </Disc>
      </Animated.View>
      <Animated.View style={[{ position: "absolute", left: move([mid - d / 2, wide ? -d * 0.86 : stage - d * 0.24, mid - d * 0.22]), top: d * 0.03 }, ink]}>
        <Disc size={d} color={c.yours}>
          <Say face={HEAD} size={d * 0.38} lead={1.3} style={{ marginLeft: scene === 2 ? d * 0.26 : 0 }}>
            A
          </Say>
        </Disc>
      </Animated.View>
    </View>
  );

  const words = (
    <View style={{ flex: 1, paddingHorizontal: wide ? 0 : 22, justifyContent: "center" }}>
      <Say h={1} face={HEAD} size={wide ? 46 : 32} lead={1.15}>
        {who ? MEMBERS[who].relation : "Your host"}
      </Say>
      <Say size={18} lead={1.3} color={c.soft}>
        {segment.kind === "real" ? `Own voice, in ${LANGUAGE[segment.lang].english}` : segment.kind === "yours" ? "The same words, in your language" : "In your language"}
      </Say>
      {who ? (
        <Say lang={MEMBERS[who].lang} size={segment.kind === "real" ? (wide ? 32 : 26) : wide ? 22 : 18} lead={1.5} style={{ marginTop: 12 }}>
          <Words text={NOTES[who].own} into={segment.kind === "real" ? show.into : 1} on={segment.kind === "real" ? c.ink : c.soft} off={c.faint} />
        </Say>
      ) : null}
      {segment.kind !== "real" ? (
        <Say face={MID} size={wide ? 36 : 28} lead={1.22} style={{ marginTop: 10 }}>
          <Words text={segment.text} into={show.into} on={c.ink} off={c.faint} />
        </Say>
      ) : null}
    </View>
  );

  const controls = (
    <View style={{ paddingHorizontal: wide ? 0 : 22 }}>
      <View aria-hidden style={{ flexDirection: "row", alignItems: "center", height: 26, isolation: "isolate" }}>
        {show.segments.map((s, i) => {
          const colour = s.kind === "real" ? COLOUR[s.who!] : c.yours;
          const said = i < show.index;
          const now = i === show.index;
          return (
            <View key={i} style={[{ flex: s.secs, height: 26, marginLeft: i ? -7 : 0, borderRadius: 13, backgroundColor: said || now ? colour : c.line, opacity: now || said ? 1 : 0.8, borderWidth: now ? 3 : 0, borderColor: c.ink }, ink]} />
          );
        })}
      </View>
      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14, justifyContent: "space-between" }}>
        <Say size={17} style={{ width: 80 }}>
          {clock(show.total - show.at)} left
        </Say>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Tap label="Back a little" onPress={show.prev} style={middle}>
            <Icon name="prev" size={28} color={c.ink} />
          </Tap>
          <Tap label={show.playing ? "Pause" : "Play"} onPress={show.toggle} style={[middle, { width: 80, height: 80, borderRadius: 40, backgroundColor: c.ink }]}>
            <Icon name={show.playing ? "pause" : "play"} size={36} color={c.yours} />
          </Tap>
          <Tap label="Next voice" onPress={show.next} style={middle}>
            <Icon name="next" size={28} color={c.ink} />
          </Tap>
        </View>
        <View style={{ width: 80 }} />
      </View>
    </View>
  );

  return wide ? (
    <View style={{ flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 48, gap: 48 }}>
      {circles}
      <View style={{ flex: 1, alignSelf: "stretch", paddingVertical: 24 }}>
        {words}
        {controls}
      </View>
    </View>
  ) : (
    <View style={{ flex: 1 }}>
      {circles}
      {words}
      {controls}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Record: your circle grows with your voice until it reaches everyone
// ---------------------------------------------------------------------------

function Speak({ width, height, wide, go, held, hear, onSent }: Common & { held: boolean; hear: () => void; onSent: () => void }) {
  const rec = useRecorder(held, onSent);
  const on = rec.state === "recording";
  const sent = rec.state === "sent";
  const stage = Math.min(width, 460, height * 0.52);
  const d = stage * 0.56;
  const swell = useGlide(on ? 1.06 + rec.level * 0.3 : sent ? 1.36 : 1, 140);
  const spots: [MemberId, number, number][] = [["asha", 0.13, 0.17], ["kavin", 0.88, 0.2], ["rupa", 0.12, 0.84], ["ravi", 0.88, 0.82]];
  const small = stage * 0.2;
  return (
    <View style={{ flex: 1, paddingHorizontal: 22, width: "100%", maxWidth: 560, alignSelf: "center" }}>
      <Say h={1} face={HEAD} size={wide ? 46 : 37} lead={1.1} center style={{ marginTop: 6 }}>
        {rec.state === "review" ? "Send this to the family?" : sent ? "They can all hear you" : PROMPT.en}
      </Say>
      <Say size={18} color={c.soft} center style={{ marginTop: 6 }}>
        {rec.state === "review" ? `${rec.said} seconds recorded` : sent ? "Each in their own language." : "Speak as you would at the dinner table."}
      </Say>
      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ width: stage, height: stage, alignSelf: "center", isolation: "isolate" }}>
          {spots.map(([id, x, y]) => (
            <Disc key={id} size={small} color={COLOUR[id]} hollow={!sent} style={{ position: "absolute", left: x * stage - small / 2, top: y * stage - small / 2 }}>
              <Say lang={MEMBERS[id].lang} bold size={small * 0.4} lead={1.3} face={faceOf(id)}>
                {LANGUAGE[MEMBERS[id].lang].letter}
              </Say>
            </Disc>
          ))}
          <Animated.View aria-hidden style={[{ position: "absolute", left: (stage - d) / 2, top: (stage - d) / 2, width: d, height: d, borderRadius: d / 2, backgroundColor: "#FFE38F", transform: [{ scale: swell }] }, ink]} />
          <Tap
            label={on ? "Stop recording" : sent ? "Play the show" : "Start recording"}
            onPress={on ? rec.stop : sent ? hear : rec.start}
            style={[middle, { position: "absolute", left: (stage - d) / 2, top: (stage - d) / 2, width: d, height: d, borderRadius: d / 2, backgroundColor: c.yours, gap: 2 }]}
          >
            {on ? (
              <Say face={HEAD} size={d * 0.36} lead={1} maxFontSizeMultiplier={1}>
                {rec.left}
              </Say>
            ) : (
              <Icon name={sent ? "play" : rec.state === "review" ? "again" : "mic"} size={d * 0.32} color={c.ink} />
            )}
            <Say face={HEAD} size={22} lead={1.2} maxFontSizeMultiplier={1}>
              {on ? "Stop" : sent ? "Play" : rec.state === "review" ? "Again" : "Speak"}
            </Say>
          </Tap>
        </View>
      </View>
      <View style={{ minHeight: 64, justifyContent: "center" }}>
        {rec.state === "review" ? (
          <Button icon="check" label="Send to the family" onPress={rec.send} />
        ) : sent ? (
          <Button label="Back to the family" onPress={() => go("home")} />
        ) : (
          <Say size={18} color={c.soft} center>
            {on ? `${rec.left} seconds left. It stops by itself.` : "Up to 28 seconds, in any language."}
          </Say>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Call: the button is the place where the two circles meet
// ---------------------------------------------------------------------------

function Meet({ width, height, wide, go, hear }: Common & { hear: () => void }) {
  const { talk, call, yes, later } = useTalk();
  const joined = talk === "called" || talk === "yes";
  const r = Math.min(wide ? 150 : width * 0.32, height * 0.175);
  const off = r * 0.46;
  const tall = 2 * Math.sqrt(r * r - off * off);
  const across = 2 * (r - off);
  const w = 2 * (r + off);
  return (
    <View style={{ flex: 1, paddingHorizontal: 22, width: "100%", maxWidth: 560, alignSelf: "center" }}>
      <Say h={1} face={HEAD} size={wide ? 60 : 50} lead={1.08} center style={{ marginTop: 8 }}>
        {joined ? (talk === "yes" ? "Lovely." : "Did you talk?") : CALL.who.relation}
      </Say>
      <Say size={22} lead={1.35} center style={{ marginTop: 8 }}>
        {talk === "ask"
          ? CALL.reason
          : talk === "later"
            ? "No hurry. The button stays here."
            : talk === "yes"
              ? `That makes ${CALL.callsThisWeek + 1} calls home this week.`
              : "This is a sample family, so nothing was dialled."}
      </Say>
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <View style={{ width: w, height: 2 * r }}>
          <Disc size={2 * r} color={COLOUR.rupa} style={{ position: "absolute", left: 0 }} />
          <Disc size={2 * r} color={c.yours} style={{ position: "absolute", right: 0 }} />
          <Say lang="bn" bold size={r * 0.6} lead={1.3} style={{ position: "absolute", left: off * 0.42, top: r - r * 0.39 }}>
            {LANGUAGE.bn.letter}
          </Say>
          <Say face={HEAD} size={r * 0.6} lead={1.3} style={{ position: "absolute", right: off * 0.42, top: r - r * 0.39 }}>
            A
          </Say>
          <Tap
            label="Call Rupa Mashi"
            onPress={call}
            disabled={joined}
            style={[middle, { position: "absolute", left: 2 * off, top: r - tall / 2, width: across, height: tall }]}
          >
            <View aria-hidden style={{ position: "absolute", left: -2, top: -2 }}>
              <Svg width={Math.ceil(across) + 4} height={Math.ceil(tall) + 4} viewBox={`-2 -2 ${Math.ceil(across) + 4} ${Math.ceil(tall) + 4}`}>
                <Path d={`M${across / 2} 0A${r} ${r} 0 0 1 ${across / 2} ${tall}A${r} ${r} 0 0 1 ${across / 2} 0Z`} fill={joined ? c.ink : c.call} />
              </Svg>
            </View>
            <Icon name={talk === "yes" ? "check" : "phone"} size={r * 0.42} color={c.paper} />
            {joined ? null : (
              <Say face={HEAD} size={24} lead={1.3} color={c.paper} maxFontSizeMultiplier={1}>
                Call
              </Say>
            )}
          </Tap>
        </View>
      </View>
      <View style={{ gap: 10 }}>
        {talk === "called" ? (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Button quiet label="Not yet" onPress={later} />
            <Button label="Yes, we did" onPress={yes} />
          </View>
        ) : talk === "yes" ? (
          <Button label="Back to the family" onPress={() => go("home")} />
        ) : (
          <Button quiet icon="again" label="Listen again" onPress={hear} />
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

const middle = { alignItems: "center", justifyContent: "center" } as const;

function Disc({ size, color, hollow, style, children }: { size: number; color: string; hollow?: boolean; style?: ViewStyle; children?: ReactNode }) {
  return (
    <View
      style={[
        middle,
        { width: size, height: size, borderRadius: size / 2 },
        hollow ? { borderWidth: Math.max(3, size * 0.055), borderColor: color } : { backgroundColor: color },
        ink,
        style,
      ]}
    >
      {children}
    </View>
  );
}

function Button({ icon, label, quiet, onPress }: { icon?: IconName; label: string; quiet?: boolean; onPress: () => void }) {
  const text = quiet ? c.ink : c.paper;
  return (
    <Tap
      label={label}
      onPress={onPress}
      style={[middle, { flexGrow: 1, flexBasis: "auto", minHeight: 62, borderRadius: 31, flexDirection: "row", gap: 10, paddingHorizontal: 26, backgroundColor: quiet ? c.paper : c.ink, borderWidth: 2.5, borderColor: c.ink }]}
    >
      {icon ? <Icon name={icon} size={26} color={text} /> : null}
      <Say face={MID} size={20} lead={1.25} color={text}>
        {label}
      </Say>
    </Tap>
  );
}
