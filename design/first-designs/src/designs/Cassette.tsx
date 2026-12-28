/**
 * Cassette. Every week is a tape. Side A is their real voices, side B is the same tape in your
 * language, and you turn it over whenever you like.
 */
import { useMemo, useState, type ReactNode } from "react";
import { Animated, ScrollView, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect } from "react-native-svg";
import { CALL, FAMILY, LANGUAGE, ME, MEMBERS, PROMPT, SHOW, SPOKE, clock, segmentsFor, type Segment } from "../show/family";
import { useGlide, useRecorder, useShow, useSpin, useTalk, type Show } from "../show/hooks";
import { Icon, Tap, WIDE, Words, makeSay, type DesignProps, type IconName, type Screen } from "../ui/kit";

const c = {
  paper: "#FFFFFF",
  ink: "#14121F",
  soft: "#5B5870",
  line: "#D9D7E3",
  pink: "#FF5A9D",
  blue: "#2B3BE8",
  lemon: "#FFE24A",
  mint: "#5FE0B0",
  shell: "#23202F",
  rec: "#D3123F",
};

const Say = makeSay(
  {
    en: { text: "Kanit_500Medium", bold: "Kanit_800ExtraBold_Italic" },
    hi: { text: "Kalam_700Bold", bold: "Kalam_700Bold" },
    ta: { text: "Kavivanar_400Regular", bold: "Kavivanar_400Regular" },
    bn: { text: "HindSiliguri_500Medium", bold: "HindSiliguri_500Medium" },
    te: { text: "AnekTelugu_700Bold", bold: "AnekTelugu_700Bold" },
  },
  c.ink,
);
/** Written on the label by hand. */
const HAND = "Kalam_700Bold";

type Side = "A" | "B";
/** Both sides have the same pieces in the same order, so turning over keeps your place. */
const sideOf = (all: Segment[], side: Side) => all.filter((s) => s.kind !== (side === "A" ? "yours" : "real"));

export function Cassette({ start, width, height, top, bottom, held }: DesignProps) {
  const [screen, setScreen] = useState<Screen>(start);
  const [side, setSide] = useState<Side>("A");
  const [spoke, setSpoke] = useState(false);
  const all = useMemo(() => segmentsFor("en"), []);
  const segments = useMemo(() => sideOf(all, side), [all, side]);
  const show = useShow(segments, start === "listen" ? 2 : 0, () => setScreen("call"));
  const wide = width >= WIDE;

  const go = (to: Screen) => {
    if (to !== "listen") show.pause();
    setScreen(to);
  };
  const turnOver = () => {
    const place = show.index;
    setSide(side === "A" ? "B" : "A");
    // The two sides run at different speeds, so find the same piece again.
    const other = sideOf(all, side === "A" ? "B" : "A");
    show.seek(other.slice(0, place).reduce((sum, s) => sum + s.secs, 0) + show.into * other[place]!.secs);
  };
  const play = (from = 0) => {
    show.jump(from);
    setScreen("listen");
  };
  const common = { top, bottom, width, height, wide, go };
  return (
    <View style={{ width, height, backgroundColor: c.paper }}>
      {screen === "home" ? (
        <Shelf {...common} play={play} segments={segments} spoke={spoke} />
      ) : screen === "listen" ? (
        <Deck {...common} show={show} side={side} turnOver={turnOver} />
      ) : screen === "record" ? (
        <Blank {...common} held={!!held} play={play} onSent={() => setSpoke(true)} />
      ) : (
        <Liner {...common} play={play} />
      )}
    </View>
  );
}

type Common = { top: number; bottom: number; width: number; height: number; wide: boolean; go: (to: Screen) => void };

function Bar({ go, color = c.ink, title = "Ghar FM", home, wide }: { go: (to: Screen) => void; color?: string; title?: string; home?: boolean; wide: boolean }) {
  return (
    <View style={{ height: 56, paddingHorizontal: wide ? 48 : 20, flexDirection: "row", alignItems: "center" }}>
      {home ? null : (
        <Tap label="Back to your tapes" onPress={() => go("home")} style={{ justifyContent: "center" }}>
          <Icon name="back" size={26} color={color} />
        </Tap>
      )}
      <Say bold size={22} color={color} style={{ flex: 1 }}>
        {title}
      </Say>
      {home ? <Say size={15} color={color}>{FAMILY}</Say> : null}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Home: this week's tape, who is on it, and the tapes before it
// ---------------------------------------------------------------------------

function Shelf({ top, bottom, width, height, wide, go, play, segments, spoke }: Common & { play: (from?: number) => void; segments: Segment[]; spoke: boolean }) {
  const tape = wide ? 500 : Math.min(width - 48, 340);
  const cover = (
    <View style={{ backgroundColor: c.pink, paddingTop: top, width: wide ? width * 0.5 : undefined, height: wide ? height : undefined }}>
      <Bar go={go} home wide={wide} />
      <View style={{ alignItems: "center", justifyContent: "center", flex: wide ? 1 : undefined, paddingBottom: wide ? 40 : 34, paddingTop: 6 }}>
        <View style={{ transform: [{ rotate: "-4deg" }] }}>
          <Tape width={tape} title={SHOW.title} done={0} side="A" />
        </View>
        <Tap
          label="Play this week's tape"
          onPress={() => play()}
          style={{
            position: wide ? "relative" : "absolute", marginTop: wide ? 36 : 0, bottom: wide ? undefined : -32, minHeight: 64,
            borderRadius: 32, backgroundColor: c.ink, flexDirection: "row", alignItems: "center", gap: 12, paddingLeft: 22, paddingRight: 28,
          }}
        >
          <Icon name="play" size={26} color={c.lemon} />
          <Say size={20} color={c.paper}>
            Play this week&apos;s tape
          </Say>
        </Tap>
      </View>
    </View>
  );
  const list = (
    <View style={{ paddingHorizontal: wide ? 48 : 20, paddingTop: wide ? 28 : 46 }}>
      <Say h={1} bold size={wide ? 34 : 26}>
        On this tape
      </Say>
      <View style={{ marginTop: 6 }}>
        {SPOKE.map((id) => {
          const member = MEMBERS[id];
          const at = segments.findIndex((s) => s.who === id && s.kind !== "host");
          return (
            <Tap
              key={id}
              label={`Play ${member.relation}`}
              onPress={() => play(at)}
              style={{ flexDirection: "row", alignItems: "center", minHeight: 52, borderBottomWidth: 2, borderColor: c.line, gap: 12 }}
            >
              <Say face={HAND} size={25} lead={1.3} color={c.blue} style={{ flex: 1 }}>
                {member.relation}
              </Say>
              <Say size={15} color={c.soft}>
                {LANGUAGE[member.lang].english}, {member.spoke}
              </Say>
              <Icon name="play" size={18} color={c.ink} />
            </Tap>
          );
        })}
        <View style={{ minHeight: 52, flexDirection: "row", alignItems: "center", borderBottomWidth: 2, borderColor: c.line, gap: 12 }}>
          <Say size={18} color={c.soft} style={{ flex: 1 }}>
            Ravi Chacha
          </Say>
          <Say size={15} color={c.soft}>
            Still blank
          </Say>
        </View>
        <View style={{ minHeight: 68, flexDirection: "row", alignItems: "center", gap: 12 }}>
          <Say face={spoke ? HAND : undefined} size={spoke ? 25 : 18} lead={1.3} color={spoke ? c.blue : c.ink} style={{ flex: 1 }}>
            You
          </Say>
          <Pill icon="mic" label={spoke ? "Record another" : "Record your track"} color={c.lemon} onPress={() => go("record")} />
        </View>
      </View>
    </View>
  );
  const spines = (
    <View style={{ paddingHorizontal: wide ? 48 : 20, paddingTop: wide ? 20 : 8 }}>
      <Say h={2} size={18} color={c.soft}>
        Older tapes
      </Say>
      <View style={{ marginTop: 8, gap: 4 }}>
        {SHOW.past.map((old, i) => (
          <View key={old.title} style={{ minHeight: 44, borderRadius: 4, backgroundColor: [c.blue, c.mint, c.lemon][i], flexDirection: "row", alignItems: "center", paddingHorizontal: 14, gap: 10 }}>
            <Say size={16} lead={1.2} color={i ? c.ink : c.paper} numberOfLines={1} style={{ flex: 1 }}>
              {old.title}
            </Say>
            <Say size={14} color={i ? c.ink : c.paper}>
              {old.day.replace("December", "Dec")}
            </Say>
          </View>
        ))}
      </View>
    </View>
  );
  if (wide) {
    return (
      <View style={{ flex: 1, flexDirection: "row" }}>
        {cover}
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, justifyContent: "center", paddingVertical: 24 }}>
          {list}
          {spines}
        </ScrollView>
      </View>
    );
  }
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: bottom + 24 }} showsVerticalScrollIndicator={false}>
      <View style={{ zIndex: 1 }}>{cover}</View>
      {list}
      {spines}
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Listen
// ---------------------------------------------------------------------------

function Deck({ top, bottom, width, wide, go, show, side, turnOver }: Common & { show: Show; side: Side; turnOver: () => void }) {
  const ground = side === "A" ? c.pink : c.blue;
  const ink = side === "A" ? c.ink : c.paper;
  const quiet = side === "A" ? "#7A1F48" : "#BCC3FF";
  const { segment } = show;
  const speaking = segment.kind === "real" || segment.kind === "yours";
  const name = speaking ? MEMBERS[segment.who!].relation : "Ghar FM";
  const flip = useGlide(side === "A" ? 0 : 1, 700);
  const tape = wide ? 480 : Math.min(width - 56, 330);

  const machine = (
    <View style={{ alignItems: "center", gap: 18 }}>
      <Animated.View
        style={{
          transform: [
            { perspective: 900 },
            // Goes round to the edge and comes back, so the label is never seen in reverse.
            { rotateY: flip.interpolate({ inputRange: [0, 0.5, 0.5001, 1], outputRange: ["0deg", "90deg", "-90deg", "0deg"] }) },
          ],
        }}
      >
        <Tape width={tape} title={SHOW.title} done={show.done} side={side} playing={show.playing} />
      </Animated.View>
      <Tap
        label={side === "A" ? "Turn over to side B, in English" : "Turn over to side A, their own voices"}
        onPress={turnOver}
        style={{ minHeight: 52, borderRadius: 26, borderWidth: 3, borderColor: ink, paddingHorizontal: 22, flexDirection: "row", alignItems: "center", gap: 10 }}
      >
        <Icon name="flip" size={24} color={ink} />
        <Say size={18} color={ink}>
          {side === "A" ? "Turn over for English" : "Turn over for their voices"}
        </Say>
      </Tap>
    </View>
  );

  const words = (
    <View style={{ flex: 1, justifyContent: "center", paddingVertical: 8 }}>
      <Say h={1} face={HAND} size={wide ? 58 : 44} lead={1.25} color={ink}>
        {name}
      </Say>
      <Say size={16} color={ink}>
        {speaking
          ? side === "A"
            ? `Own voice, in ${LANGUAGE[segment.lang].english}`
            : "In English"
          : "Your host"}
      </Say>
      <Say lang={segment.lang} size={wide ? 34 : 26} lead={segment.lang === "en" ? 1.3 : 1.5} color={ink} style={{ marginTop: 12 }}>
        <Words text={segment.text} into={show.into} on={ink} off={quiet} />
      </Say>
    </View>
  );

  const controls = (
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <Say size={16} color={ink} style={{ width: 64 }}>
        {clock(show.at)}
      </Say>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
        <Tap label="Back a little" onPress={show.prev} style={middle}>
          <Icon name="prev" size={28} color={ink} />
        </Tap>
        <Tap label={show.playing ? "Pause" : "Play"} onPress={show.toggle} style={[middle, { width: 78, height: 78, borderRadius: 39, backgroundColor: ink }]}>
          <Icon name={show.playing ? "pause" : "play"} size={34} color={side === "A" ? c.lemon : c.blue} />
        </Tap>
        <Tap label="Next voice" onPress={show.next} style={middle}>
          <Icon name="next" size={28} color={ink} />
        </Tap>
      </View>
      <Say size={16} color={ink} style={{ width: 64, textAlign: "right" }}>
        {clock(show.total)}
      </Say>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: ground, paddingTop: top, paddingBottom: bottom + 16 }}>
      <Bar go={go} color={ink} wide={wide} title={side === "A" ? "Side A, their voices" : "Side B, in English"} />
      {wide ? (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", paddingHorizontal: 48, gap: 56 }}>
          {machine}
          <View style={{ flex: 1, alignSelf: "stretch", paddingVertical: 20 }}>
            {words}
            {controls}
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: 6 }}>
          {machine}
          {words}
          {controls}
        </View>
      )}
    </View>
  );
}

// ---------------------------------------------------------------------------
// Record: the tape winds across as your time runs out
// ---------------------------------------------------------------------------

function Blank({ top, bottom, width, wide, go, held, play, onSent }: Common & { held: boolean; play: () => void; onSent: () => void }) {
  const rec = useRecorder(held, onSent);
  const on = rec.state === "recording";
  const sent = rec.state === "sent";
  return (
    <View style={{ flex: 1, backgroundColor: c.lemon, paddingTop: top, paddingBottom: bottom + 16 }}>
      <Bar go={go} wide={wide} title="Your track" />
      <View style={{ flex: 1, paddingHorizontal: 24, width: "100%", maxWidth: 560, alignSelf: "center" }}>
        <Say h={1} bold size={wide ? 46 : 36} lead={1.1} style={{ marginTop: 8 }}>
          {rec.state === "review" ? "Keep this one?" : sent ? "You are on the tape." : PROMPT.en}
        </Say>
        <Say size={17} style={{ marginTop: 8 }}>
          {rec.state === "review"
            ? `${rec.said} seconds recorded`
            : sent
              ? "Everyone will hear you, each in their own language."
              : "Speak in any language. The tape stops by itself."}
        </Say>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 14 }}>
          <View style={{ transform: [{ rotate: "2deg" }] }}>
            <Tape width={Math.min(width - 56, 340)} title={`${ME.name}'s track`} done={rec.used} side="A" playing={on && !held} />
          </View>
          <View style={{ alignItems: "center", minHeight: 96 }}>
            {on || rec.state === "idle" ? (
              <>
                <Say bold size={64} lead={1.05}>
                  {rec.left}
                </Say>
                <Say size={17}>seconds {on ? "left" : "of tape"}</Say>
              </>
            ) : null}
          </View>
        </View>
        {rec.state === "review" ? (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <Wide label="Record again" paper onPress={rec.start} />
            <Wide label="Keep it" onPress={rec.send} />
          </View>
        ) : sent ? (
          <View style={{ flexDirection: "row" }}>
            <Wide icon="play" label="Play the tape" onPress={play} />
          </View>
        ) : (
          <View style={{ alignItems: "center", gap: 8 }}>
            <Tap
              label={on ? "Stop recording" : "Start recording"}
              onPress={on ? rec.stop : rec.start}
              style={[middle, { width: 104, height: 104, borderRadius: 52, backgroundColor: c.rec, borderWidth: 7, borderColor: c.ink }]}
            >
              <Icon name={on ? "stop" : "mic"} size={42} color={c.paper} />
            </Tap>
            <Say size={18}>{on ? "Stop" : "Record"}</Say>
          </View>
        )}
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Call: the tape runs out and leads to the phone
// ---------------------------------------------------------------------------

function Liner({ top, bottom, width, height, wide, go, play }: Common & { play: () => void }) {
  const { talk, call, yes, later } = useTalk();
  const w = Math.min(width, 560);
  // Long enough to end behind the card, on a short screen or a tall one.
  const ribbon = Math.max(190, height * 0.72 - top - 174);
  return (
    <View style={{ flex: 1, backgroundColor: c.blue, paddingTop: top, paddingBottom: bottom + 16 }}>
      <Bar go={go} color={c.paper} wide={wide} title="End of the tape" />
      <View style={{ flex: 1, width: w, alignSelf: "center", paddingHorizontal: 24 }}>
        <View style={{ alignItems: "center", height: height < 780 ? 170 : 210 }}>
          <View style={{ position: "absolute", top: 118, left: 0, right: 0, alignItems: "center" }} aria-hidden>
            <Svg width={300} height={ribbon} viewBox={`0 0 300 ${ribbon}`}>
              <Path
                d={`M84 0c-6 40-62 34-58 78 4 40 74 38 74 2 0-34-58-28-46 22 14 58 126 20 150-14 22-32-22-54-36-26-16 34 44 62 74 40 26-20 30-10 20 22-14 40-112 20-112 66V${ribbon}`}
                fill="none" stroke={c.shell} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
              />
            </Svg>
          </View>
          <View style={{ transform: [{ rotate: "-3deg" }] }}>
            <Tape width={228} title={SHOW.title} done={1} side="B" />
          </View>
        </View>
        <View style={{ flex: 1, justifyContent: "flex-end" }}>
          <View style={{ backgroundColor: c.paper, borderRadius: 10, padding: 24, paddingTop: 20 }}>
            <Say h={1} face={HAND} size={44} lead={1.25} color={c.blue}>
              {talk === "ask" || talk === "later" ? CALL.who.relation : talk === "yes" ? "Lovely!" : "Did you talk?"}
            </Say>
            <Say size={20} lead={1.4} style={{ marginTop: 4 }}>
              {talk === "ask"
                ? CALL.reason
                : talk === "later"
                  ? "No hurry. The button waits here for you."
                  : talk === "yes"
                    ? `That makes ${CALL.callsThisWeek + 1} calls home this week.`
                    : "This is a sample family, so nothing was dialled."}
            </Say>
            <View style={{ flexDirection: "row", gap: 12, marginTop: 20 }}>
              {talk === "called" ? (
                <>
                  <Wide label="Not yet" paper onPress={later} />
                  <Wide label="Yes, we did" onPress={yes} />
                </>
              ) : talk === "yes" ? (
                <Wide label="Back to your tapes" onPress={() => go("home")} />
              ) : (
                <Wide icon="phone" label="Call Rupa Mashi" pink onPress={call} />
              )}
            </View>
          </View>
        </View>
        <Tap label="Rewind and play again" onPress={play} style={[middle, { marginTop: 10, flexDirection: "row", gap: 8 }]}>
          <Icon name="again" size={20} color={c.paper} />
          <Say size={17} color={c.paper}>
            Rewind and play again
          </Say>
        </Tap>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

const middle = { alignItems: "center", justifyContent: "center" } as const;

function Pill({ icon, label, color, onPress }: { icon: IconName; label: string; color: string; onPress: () => void }) {
  return (
    <Tap label={label} onPress={onPress} style={{ minHeight: 48, borderRadius: 24, backgroundColor: color, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 18 }}>
      <Icon name={icon} size={20} color={c.ink} />
      <Say size={17}>{label}</Say>
    </Tap>
  );
}

function Wide({ icon, label, paper, pink, onPress }: { icon?: IconName; label: string; paper?: boolean; pink?: boolean; onPress: () => void }) {
  const ink = paper || pink ? c.ink : c.paper;
  return (
    <Tap
      label={label}
      onPress={onPress}
      style={[middle, { flex: 1, minHeight: 64, borderRadius: 32, flexDirection: "row", gap: 10, paddingHorizontal: 12, backgroundColor: paper ? c.paper : pink ? c.pink : c.ink, borderWidth: 3, borderColor: pink ? c.pink : c.ink }]}
    >
      {icon ? <Icon name={icon} size={24} color={ink} /> : null}
      <Say size={18} lead={1.2} color={ink} center style={{ flexShrink: 1 }}>
        {label}
      </Say>
    </Tap>
  );
}

let made = 0;
type TapeProps = { width: number; title: string; done: number; side: Side; playing?: boolean };

/** The tape on the left reel gets smaller and the one on the right gets bigger. That is the progress bar. */
function Tape({ width, title, done, side, playing = false }: TapeProps) {
  const [id] = useState(() => `tape${made++}`);
  const spin = useSpin(playing);
  const k = width / 340;
  const height = 216 * k;
  const left = 50 - done * 26;
  const right = 24 + done * 26;
  const stripe = side === "A" ? [c.blue, c.mint, c.lemon] : [c.pink, c.lemon, c.mint];
  return (
    <View aria-hidden pointerEvents="none" style={{ width, height }}>
      <Svg width={width} height={height} viewBox="0 0 340 216">
        <Defs>
          <ClipPath id={id}>
            <Rect x={84} y={92} width={172} height={50} rx={8} />
          </ClipPath>
        </Defs>
        <Rect x={0} y={0} width={340} height={216} rx={14} fill={c.shell} />
        <Rect x={16} y={14} width={308} height={146} rx={8} fill={c.paper} />
        {stripe.map((color, i) => (
          <Rect key={color} x={16} y={82 + i * 24} width={308} height={24} fill={color} />
        ))}
        <Rect x={16} y={154} width={308} height={6} fill={c.paper} />
        <Line x1={62} x2={308} y1={46} y2={46} stroke={c.line} strokeWidth={2} />
        <Line x1={62} x2={308} y1={71} y2={71} stroke={c.line} strokeWidth={2} />
        <Rect x={76} y={84} width={188} height={66} rx={14} fill={c.shell} />
        <Rect x={84} y={92} width={172} height={50} rx={8} fill="#F3F1FA" />
        <G clipPath={`url(#${id})`}>
          <Circle cx={112} cy={117} r={left} fill="#5A3A2E" />
          <Circle cx={228} cy={117} r={right} fill="#5A3A2E" />
        </G>
        <Path d="M70 216 82 172h176l12 44Z" fill="#38344A" />
        {[102, 142, 198, 238].map((x) => (
          <Circle key={x} cx={x} cy={196} r={6} fill={c.shell} />
        ))}
        {[[10, 9], [330, 9], [10, 206], [330, 206]].map(([x, y]) => (
          <Circle key={`${x}${y}`} cx={x} cy={y} r={3.6} fill="#5B566E" />
        ))}
      </Svg>
      <View style={{ position: "absolute", left: 24 * k, top: 18 * k, width: 32 * k, height: 32 * k, ...middle, backgroundColor: c.ink, borderRadius: 5 * k }}>
        <Say bold size={21 * k} lead={1.2} color={c.paper}>
          {side}
        </Say>
      </View>
      <View style={{ position: "absolute", left: 66 * k, right: 20 * k, top: 21 * k }}>
        <Say face={HAND} size={18.5 * k} lead={1.35} color={c.blue} numberOfLines={2} maxFontSizeMultiplier={1}>
          {title}
        </Say>
      </View>
      {[112, 228].map((x) => (
        <Reel key={x} x={x * k} y={117 * k} size={42 * k} spin={spin} />
      ))}
    </View>
  );
}

function Reel({ x, y, size, spin }: { x: number; y: number; size: number; spin: Animated.AnimatedInterpolation<string> }): ReactNode {
  return (
    <Animated.View style={{ position: "absolute", left: x - size / 2, top: y - size / 2, transform: [{ rotate: spin }] }}>
      <Svg width={size} height={size} viewBox="0 0 42 42">
        <Circle cx={21} cy={21} r={20} fill={c.paper} stroke={c.shell} strokeWidth={2} />
        <Circle cx={21} cy={21} r={11} fill={c.shell} />
        {Array.from({ length: 6 }, (_, i) => (
          <Rect key={i} x={19} y={8} width={4} height={8} fill={c.paper} transform={`rotate(${i * 60} 21 21)`} />
        ))}
      </Svg>
    </Animated.View>
  );
}
