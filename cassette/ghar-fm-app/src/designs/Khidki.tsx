/**
 * Khidki, which means window. The family lives in one building, however far apart they are.
 * Open shutters mean someone has spoken this week. Shut ones are waiting.
 */
import { useMemo, useState } from "react";
import { View } from "react-native";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Line, Path, Polygon, Rect } from "react-native-svg";
import { CALL, FAMILY, LANGUAGE, MEMBERS, NOTES, PROMPT, SHOW, clock, segmentsFor, type MemberId } from "../show/family";
import { useRecorder, useShow, useTalk, type Show } from "../show/hooks";
import { Icon, Tap, WIDE, Words, makeSay, type DesignProps, type IconName, type Screen } from "../ui/kit";

const c = {
  sky: "#A6E3E9",
  wall: "#FA9DB0",
  shade: "#EE7F97",
  trim: "#FFFFFF",
  shutter: "#0D7C63",
  slat: "#0A5F4C",
  ground: "#0B4A43",
  ink: "#0E2B2A",
  marigold: "#FFB51F",
  room: "#FFD05A",
  inside: "#1D5A5C",
  soft: "#5B2434",
};

const Say = makeSay(
  {
    en: { text: "Baloo2_500Medium", bold: "Baloo2_700Bold" },
    hi: { text: "Baloo2_500Medium", bold: "Baloo2_700Bold" },
    ta: { text: "BalooThambi2_500Medium", bold: "BalooThambi2_700Bold" },
    bn: { text: "BalooDa2_500Medium", bold: "BalooDa2_700Bold" },
    te: { text: "AnekTelugu_700Bold", bold: "AnekTelugu_700Bold" },
  },
  c.ink,
);
const BIG = "Baloo2_800ExtraBold";

export function Khidki({ start, width, height, top, bottom, held }: DesignProps) {
  const [screen, setScreen] = useState<Screen>(start);
  const [spoke, setSpoke] = useState(false);
  const segments = useMemo(() => segmentsFor("en"), []);
  const show = useShow(segments, start === "listen" ? 2 : 0, () => setScreen("call"));
  const wide = width >= WIDE;
  const go = (to: Screen) => {
    if (to !== "listen") show.pause();
    setScreen(to);
  };
  const hear = (who?: MemberId) => {
    show.jump(who ? segments.findIndex((s) => s.who === who && s.kind === "real") : 0);
    setScreen("listen");
  };
  const common = { width, height, top, bottom, wide, go };
  return (
    <View style={{ width, height, backgroundColor: c.wall }}>
      {screen === "home" ? <Building {...common} hear={hear} spoke={spoke} /> : null}
      {screen === "listen" ? <AtTheWindow {...common} show={show} /> : null}
      {screen === "record" ? <MyRoom {...common} held={!!held} hear={() => hear()} onSent={() => setSpoke(true)} /> : null}
      {screen === "call" ? <TwoWindows {...common} hear={() => hear()} /> : null}
    </View>
  );
}

type Common = { width: number; height: number; top: number; bottom: number; wide: boolean; go: (to: Screen) => void };

// ---------------------------------------------------------------------------
// Home: the building
// ---------------------------------------------------------------------------

function Building({ width, height, top, bottom, wide, go, hear, spoke }: Common & { hear: (who?: MemberId) => void; spoke: boolean }) {
  const [knocked, setKnocked] = useState(false);
  const skyHeight = top + (wide ? 96 : 60);
  const row = wide ? height - skyHeight - 26 - 200 : Math.max(168, Math.min(238, (height - skyHeight - 26 - 272 - bottom) / 2));
  const tall = wide ? Math.min(row - 104, ((width - 80) / 5) * 1.2) : row - 58;
  const home: MemberId[] = wide ? ["asha", "kavin", "rupa", "ravi", "meera"] : ["asha", "kavin", "rupa", "ravi"];

  const flat = (id: MemberId) => {
    const member = MEMBERS[id];
    const me = id === "meera";
    const isOpen = me ? spoke : !!member.spoke;
    const under = isOpen
      ? `Spoke ${member.spoke ?? "today"}`
      : me
        ? "Your window is shut"
        : knocked
          ? "You knocked"
          : "Shut. Tap to knock";
    return (
      <Tap
        key={id}
        label={member.spoke ? `Hear ${member.relation}. ${under}` : me ? (spoke ? "Speak again. You spoke today" : "Open your window and speak") : `Knock for ${member.relation}`}
        onPress={() => (member.spoke ? hear(id) : me ? go("record") : setKnocked(true))}
        style={{ width: wide ? `${100 / home.length}%` : "50%", height: row, alignItems: "center", justifyContent: "flex-end" }}
      >
        <Window height={tall} who={isOpen ? id : null} open={isOpen ? 1 : knocked && id === "ravi" ? 0.14 : 0} />
        <Say bold size={wide ? 24 : 20} lead={1.2} style={{ marginTop: 4 }}>
          {me ? "You" : member.relation}
        </Say>
        <Say size={wide ? 17 : 15} lead={1.25} color={c.soft}>
          {under}
        </Say>
      </Tap>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: skyHeight, backgroundColor: c.sky, paddingTop: top, paddingHorizontal: wide ? 48 : 20 }}>
        <View aria-hidden style={{ position: "absolute", right: wide ? 200 : 152, top: wide ? 6 : top - 2 }}>
          <Kite size={wide ? 88 : 60} />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: wide ? 84 : 48 }}>
          <Say h={1} face={BIG} size={wide ? 40 : 28} lead={1.3}>
            Ghar FM
          </Say>
          <Say size={16}>{FAMILY}</Say>
        </View>
      </View>
      <Cornice />
      <View style={{ flexDirection: "row", flexWrap: "wrap", paddingHorizontal: wide ? 40 : 14 }}>{home.map(flat)}</View>

      <View style={{ flex: 1, backgroundColor: c.ground, marginTop: 14, paddingHorizontal: wide ? 48 : 16, paddingBottom: bottom + (wide ? 0 : 10), paddingTop: wide ? 0 : 16 }}>
        <View style={{ position: "absolute", top: -8, left: 0, right: 0, height: 8, backgroundColor: c.trim }} />
        <View style={{ flex: 1, flexDirection: wide ? "row" : "column", alignItems: wide ? "center" : "stretch", justifyContent: "space-between", gap: 14 }}>
          <View style={{ flex: wide ? 1 : undefined }}>
            <Say size={16} color={c.sky}>
              Today&apos;s show, 3 voices
            </Say>
            <Say bold size={wide ? 27 : 23} lead={1.2} color={c.trim}>
              {SHOW.title}
            </Say>
          </View>
          <View style={{ gap: 10, flexDirection: wide ? "row" : "column" }}>
            <Button icon="play" label="Listen to everyone" onPress={() => hear()} color={c.marigold} />
            <Button icon="mic" label={spoke ? "Speak again" : "Open your window and speak"} onPress={() => go("record")} color={c.trim} />
          </View>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Listen: whoever is speaking comes to the window
// ---------------------------------------------------------------------------

function AtTheWindow({ width, height, top, bottom, wide, go, show }: Common & { show: Show }) {
  const { segment } = show;
  const speaking = segment.kind === "real" || segment.kind === "yours";
  const member = speaking ? MEMBERS[segment.who!] : null;
  const note = speaking ? NOTES[segment.who!] : null;
  const tall = wide ? height - top - 300 : Math.min(320, height * 0.36);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: top + 52, backgroundColor: c.sky, paddingTop: top, paddingHorizontal: wide ? 40 : 8 }}>
        <Back label="The whole building" onPress={() => go("home")} />
      </View>
      <Cornice />
      <View style={{ flex: 1, flexDirection: wide ? "row" : "column", alignItems: "center", paddingHorizontal: wide ? 48 : 22, gap: wide ? 48 : 0 }}>
        <View style={{ paddingTop: wide ? 0 : 12, alignItems: "center", width: wide ? width * 0.34 : undefined }}>
          <Window height={tall} who={member ? member.id : "radio"} open={1} talking={show.playing && speaking} pots />
        </View>
        <View style={{ flex: 1, alignSelf: "stretch", justifyContent: "center", gap: wide ? 14 : 8, paddingVertical: 8 }}>
          <View>
            <Say h={1} face={BIG} size={wide ? 48 : 34} lead={1.15}>
              {member ? member.relation : "Ghar FM"}
            </Say>
            <Say size={17} lead={1.25} color={c.soft}>
              {segment.kind === "real"
                ? `Own voice, in ${LANGUAGE[segment.lang].english}`
                : segment.kind === "yours"
                  ? "The same words, in English"
                  : "Your host"}
            </Say>
          </View>
          {note ? (
            <Say lang={member!.lang} size={wide ? 26 : segment.kind === "real" ? 25 : 19} lead={1.45}>
              <Words text={note.own} into={segment.kind === "real" ? show.into : 1} on={segment.kind === "real" ? c.ink : c.soft} off="#8C3049" />
            </Say>
          ) : null}
          {segment.kind !== "real" ? (
            <Say bold size={wide ? 32 : 25} lead={1.25}>
              <Words text={segment.text} into={show.into} on={c.ink} off="#8C3049" />
            </Say>
          ) : null}
        </View>
      </View>
      <View style={{ backgroundColor: c.ground, paddingTop: 16, paddingBottom: bottom + 12, paddingHorizontal: wide ? 48 : 22, borderTopWidth: 8, borderColor: c.trim }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View aria-hidden style={{ flex: 1, flexDirection: "row", gap: 4 }}>
            {show.segments.map((s, i) => (
              <View key={i} style={{ flex: s.secs, height: 14, borderTopLeftRadius: 7, borderTopRightRadius: 7, backgroundColor: c.slat, overflow: "hidden" }}>
                <View style={{ height: 14, backgroundColor: c.marigold, width: i < show.index ? "100%" : i === show.index ? `${Math.round(show.into * 100)}%` : "0%" }} />
              </View>
            ))}
          </View>
          <Say size={16} lead={1.2} color={c.trim}>
            {clock(show.total - show.at)} left
          </Say>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 26, marginTop: 10 }}>
          <Tap label="Back a little" onPress={show.prev} style={middle}>
            <Icon name="prev" size={30} color={c.trim} />
          </Tap>
          <Tap label={show.playing ? "Pause" : "Play"} onPress={show.toggle} style={[middle, { width: 76, height: 76, borderRadius: 38, backgroundColor: c.marigold }]}>
            <Icon name={show.playing ? "pause" : "play"} size={36} color={c.ink} />
          </Tap>
          <Tap label="Next voice" onPress={show.next} style={middle}>
            <Icon name="next" size={30} color={c.trim} />
          </Tap>
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Record: your own room. The shutters open with your voice
// ---------------------------------------------------------------------------

function MyRoom({ height, top, bottom, wide, go, held, hear, onSent }: Common & { held: boolean; hear: () => void; onSent: () => void }) {
  const rec = useRecorder(held, onSent);
  const on = rec.state === "recording";
  const sent = rec.state === "sent";
  return (
    <View style={{ flex: 1, backgroundColor: c.room, paddingTop: top, paddingBottom: bottom + 14 }}>
      <View style={{ paddingHorizontal: wide ? 40 : 8, height: 52 }}>
        <Back label="The whole building" onPress={() => go("home")} />
      </View>
      <View style={{ flex: 1, width: "100%", maxWidth: 520, alignSelf: "center", paddingHorizontal: 22 }}>
        <Say h={1} face={BIG} size={wide ? 44 : 36} lead={1.12} center>
          {rec.state === "review" ? "Shall everyone hear this?" : sent ? "Your window is open" : PROMPT.en}
        </Say>
        <Say bold={on} size={on ? 30 : 18} lead={1.35} center style={{ marginTop: 6 }}>
          {rec.state === "review"
            ? `${rec.said} seconds recorded`
            : sent
              ? "The family can hear you now, each in their own language."
              : on
                ? `${rec.left} seconds left`
                : "Speak as you would across the balcony, in any language."}
        </Say>
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Window
            height={Math.min(wide ? 380 : 420, height * 0.47)}
            who="outside"
            open={on ? 0.45 + rec.level * 0.55 : sent ? 1 : rec.state === "review" ? 0.3 : 0}
            pots={sent}
          />
        </View>
        <View style={{ gap: 10 }}>
          {rec.state === "review" ? (
            <>
              <Button icon="check" label="Yes, send it" onPress={rec.send} color={c.shutter} light />
              <Button icon="again" label="Say it again" onPress={rec.start} color={c.trim} />
            </>
          ) : sent ? (
            <Button icon="play" label="Listen to everyone" onPress={hear} color={c.shutter} light />
          ) : (
            <Button icon={on ? "stop" : "mic"} label={on ? "Stop" : "Open the window and speak"} onPress={on ? rec.stop : rec.start} color={c.shutter} light />
          )}
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Call: a string between two windows
// ---------------------------------------------------------------------------

function TwoWindows({ width, height, top, bottom, wide, go, hear }: Common & { hear: () => void }) {
  const { talk, call, yes, later } = useTalk();
  const w = Math.min(width, 520);
  const tall = height < 780 ? 200 : 236;
  const wing = (tall * 160) / 210;
  const drop = 64;
  const joined = talk === "called" || talk === "yes";
  return (
    <View style={{ flex: 1 }}>
      <View style={{ height: top + 52, backgroundColor: c.sky, paddingTop: top, paddingHorizontal: wide ? 40 : 8 }}>
        <Back label="The whole building" onPress={() => go("home")} />
      </View>
      <Cornice />
      <View style={{ flex: 1, width: w, alignSelf: "center" }}>
        <View style={{ height: tall + drop + 40 }}>
          <View style={{ position: "absolute", left: 14, top: 16 }}>
            <Window height={tall} who="rupa" open={1} talking={joined} />
          </View>
          <View style={{ position: "absolute", right: 14, top: 16 + drop }}>
            <Window height={tall} who="meera" open={1} />
          </View>
          <View aria-hidden pointerEvents="none" style={{ position: "absolute", left: 0, top: 0 }}>
            <Svg width={w} height={tall + drop + 40}>
              <Path
                d={`M${14 + wing * 0.72} ${16 + tall * 0.78}Q${w / 2} ${joined ? tall * 0.92 + drop * 0.4 : tall + drop + 34} ${w - 14 - wing * 0.72} ${16 + drop + tall * 0.78}`}
                fill="none" stroke={c.ink} strokeWidth={3}
              />
              <Can x={14 + wing * 0.72} y={16 + tall * 0.78} />
              <Can x={w - 14 - wing * 0.72} y={16 + drop + tall * 0.78} flip />
            </Svg>
          </View>
        </View>
        <View style={{ flex: 1, paddingHorizontal: 22, justifyContent: "center" }}>
          <Say h={1} face={BIG} size={38} lead={1.15}>
            {joined ? (talk === "yes" ? "Lovely!" : "Did you talk?") : CALL.who.relation}
          </Say>
          <Say size={21} lead={1.35} style={{ marginTop: 4 }}>
            {talk === "ask"
              ? CALL.reason
              : talk === "later"
                ? "No hurry. Her window stays open."
                : talk === "yes"
                  ? `That makes ${CALL.callsThisWeek + 1} calls home this week.`
                  : "This is a sample family, so nothing was dialled."}
          </Say>
        </View>
      </View>
      <View style={{ backgroundColor: c.ground, borderTopWidth: 8, borderColor: c.trim, paddingTop: 18, paddingBottom: bottom + 14 }}>
        <View style={{ width: w, alignSelf: "center", paddingHorizontal: 22, gap: 10 }}>
          {talk === "called" ? (
            <>
              <Button icon="check" label="Yes, we did" onPress={yes} color={c.marigold} />
              <Button label="Not yet" onPress={later} color={c.trim} />
            </>
          ) : talk === "yes" ? (
            <Button label="Back to the building" onPress={() => go("home")} color={c.marigold} />
          ) : (
            <>
              <Button icon="phone" label="Call Rupa Mashi" onPress={call} color={c.marigold} />
              <Button icon="again" label="Listen again" onPress={hear} color={c.trim} />
            </>
          )}
        </View>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

const middle = { alignItems: "center", justifyContent: "center" } as const;

function Button({ icon, label, color, light, onPress }: { icon?: IconName; label: string; color: string; light?: boolean; onPress: () => void }) {
  const ink = light ? c.trim : c.ink;
  return (
    <Tap label={label} onPress={onPress} style={[middle, { minHeight: 60, borderRadius: 16, backgroundColor: color, flexDirection: "row", gap: 10, paddingHorizontal: 22 }]}>
      {icon ? <Icon name={icon} size={26} color={ink} /> : null}
      <Say bold size={20} lead={1.25} color={ink}>
        {label}
      </Say>
    </Tap>
  );
}

function Back({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap label={label} onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 8, alignSelf: "flex-start", height: 48, paddingHorizontal: 12 }}>
      <Icon name="back" size={24} color={c.ink} />
      <Say bold size={18} lead={1.3}>
        {label}
      </Say>
    </Tap>
  );
}

const Cornice = () => (
  <View aria-hidden>
    <View style={{ height: 10, backgroundColor: c.trim }} />
    <View style={{ height: 6, backgroundColor: c.shade }} />
    <View style={{ height: 4, backgroundColor: c.trim }} />
  </View>
);

const Kite = ({ size }: { size: number }) => (
  <Svg width={size} height={size} viewBox="0 0 74 78">
    <Path d="M36 40C30 58 10 54 2 78" fill="none" stroke={c.ink} strokeWidth={1.6} />
    <Polygon points="38,2 60,20 38,44 18,20" fill="#E5316A" />
    <Polygon points="38,2 60,20 38,20" fill={c.marigold} />
    <Polygon points="38,44 18,20 38,20" fill={c.marigold} />
  </Svg>
);

const Can = ({ x, y, flip }: { x: number; y: number; flip?: boolean }) => (
  <G transform={`translate(${x} ${y}) scale(${flip ? -1 : 1})`}>
    <Rect x={-20} y={-13} width={26} height={26} rx={3} fill="#D9DEE2" />
    <Rect x={-20} y={-6} width={26} height={12} fill={c.marigold} />
    <Rect x={2} y={-15} width={5} height={30} rx={2} fill="#A9B2B8" />
  </G>
);

type Seen = MemberId | "radio" | "outside" | null;
type WindowProps = { height: number; who: Seen; open: number; talking?: boolean; pots?: boolean };
const GLASS = ["#E5316A", "#FFB51F", "#2D9CDB", "#7BC043", "#F2762E"];

let made = 0;
/** A tall window with coloured glass above it, as in old houses from Kolkata to Pondicherry. */
function Window({ height, who, open, talking, pots }: WindowProps) {
  const [id] = useState(() => `pane${made++}`);
  const width = (height * 160) / 210;
  const near = 10 * Math.min(1, open * 1.6);
  const l = 80 - 70 * open;
  const r = 80 + 70 * open;
  const slats = Array.from({ length: 9 }, (_, i) => (i + 1) / 10);
  const shutter = (hinge: number, edge: number) => (
    <G>
      <Polygon points={`${hinge},76 ${edge},${76 - near} ${edge},${190 + near} ${hinge},190`} fill={c.shutter} stroke={c.slat} strokeWidth={1.6} />
      {slats.map((t) => (
        <Line
          key={t}
          x1={hinge + (edge - hinge) * 0.14} x2={hinge + (edge - hinge) * 0.86}
          y1={76 + 114 * t - near * 0.14 * (1 - 2 * t)} y2={76 + 114 * t - near * 0.86 * (1 - 2 * t)}
          stroke={c.slat} strokeWidth={3}
        />
      ))}
    </G>
  );
  return (
    <View aria-hidden pointerEvents="none" style={{ width, height }}>
      <Svg width={width} height={height} viewBox="0 0 160 210">
        <Defs>
          <ClipPath id={id}>
            <Rect x={36} y={76} width={88} height={114} />
          </ClipPath>
        </Defs>
        <Path d="M24 200V68a56 56 0 0 1 112 0v132Z" fill={c.trim} />
        {GLASS.map((color, i) => {
          const from = Math.PI + (i * Math.PI) / 5 + 0.03;
          const to = Math.PI + ((i + 1) * Math.PI) / 5 - 0.03;
          const p = (a: number, d: number) => `${80 + Math.cos(a) * d} ${66 + Math.sin(a) * d}`;
          return <Path key={color} d={`M${p(from, 13)}L${p(from, 45)}A45 45 0 0 1 ${p(to, 45)}L${p(to, 13)}A13 13 0 0 0 ${p(from, 13)}Z`} fill={color} />;
        })}
        <Path d="M69 66a11 11 0 0 1 22 0Z" fill={c.marigold} />
        <Rect x={36} y={76} width={88} height={114} fill={who === "outside" ? c.sky : c.inside} />
        <G clipPath={`url(#${id})`}>
          {who === "outside" ? <Across /> : who === "radio" ? <Radio /> : who ? <Person who={who} talking={!!talking} /> : null}
        </G>
        {shutter(36, l)}
        {shutter(124, r)}
        <Rect x={18} y={190} width={124} height={11} rx={2} fill={c.trim} />
        <Rect x={24} y={201} width={112} height={5} fill={c.shade} />
        {pots ? (
          <>
            <Pot x={34} />
            <Pot x={126} />
          </>
        ) : null}
      </Svg>
    </View>
  );
}

const Pot = ({ x }: { x: number }) => (
  <G transform={`translate(${x} 0)`}>
    <Path d="M-7 168c-6-4-4-12 1-12s4-5 9-3 8 6 5 11 1 8-6 8-6-1-9-4Z" fill="#2F8F4E" />
    <Circle cx={-5} cy={159} r={4.4} fill={c.marigold} />
    <Circle cx={4} cy={155} r={4.8} fill="#FF8A1F" />
    <Circle cx={7} cy={164} r={4} fill={c.marigold} />
    <Path d="M-10 171h20l-3 19H-7Z" fill="#B5482A" />
    <Rect x={-11.500} y={169} width={23} height={5} rx={1.500} fill="#C9572F" />
  </G>
);

/** What you see from your own room: the building across the street. */
const Across = () => (
  <G>
    <Rect x={30} y={112} width={100} height={84} fill={c.wall} />
    <Rect x={30} y={108} width={100} height={6} fill={c.trim} />
    {[46, 72, 98].map((x, i) => (
      <G key={x}>
        <Rect x={x} y={124} width={17} height={26} rx={8} fill={i === 1 ? c.shutter : c.marigold} />
        <Rect x={x} y={160} width={17} height={26} rx={8} fill={i === 2 ? c.shutter : c.marigold} />
      </G>
    ))}
    <Circle cx={108} cy={92} r={9} fill={c.trim} />
    <Circle cx={97} cy={95} r={6} fill={c.trim} />
  </G>
);

const Radio = () => (
  <G>
    <Line x1={104} y1={138} x2={120} y2={92} stroke={c.trim} strokeWidth={2.5} />
    <Rect x={46} y={136} width={68} height={54} rx={7} fill="#E5316A" />
    <Rect x={52} y={142} width={56} height={14} rx={3} fill={c.room} />
    <Rect x={84} y={142} width={2.500} height={14} fill={c.ink} />
    <Circle cx={66} cy={173} r={11.500} fill={c.ink} />
    <Circle cx={66} cy={173} r={5} fill="#E5316A" />
    <Circle cx={98} cy={173} r={7.500} fill={c.trim} />
  </G>
);

const LOOK: Record<MemberId, { skin: string; hair: string; cloth: string; edge: string }> = {
  asha: { skin: "#C08A63", hair: "#EFEDEA", cloth: "#8C5BC0", edge: "#FFD05A" },
  kavin: { skin: "#8A5638", hair: "#1B1514", cloth: "#F2762E", edge: "#FFFFFF" },
  rupa: { skin: "#C48C62", hair: "#2A1B18", cloth: "#FFFFFF", edge: "#D3222E" },
  ravi: { skin: "#9A6241", hair: "#1B1514", cloth: "#2D9CDB", edge: "#FFFFFF" },
  meera: { skin: "#A86D48", hair: "#1F1513", cloth: "#FFB51F", edge: "#E5316A" },
};

function Person({ who, talking }: { who: MemberId; talking: boolean }) {
  const { skin, hair, cloth, edge } = LOOK[who];
  const sari = who === "asha" || who === "rupa";
  return (
    <G>
      {who === "asha" ? <Circle cx={95} cy={110} r={9} fill={hair} /> : null}
      {who === "rupa" ? <Path d="M58 128c0-34 44-34 44 0 0 16 4 24 6 34H52c4-10 6-18 6-34Z" fill={hair} /> : null}
      {who === "meera" ? <Path d="M94 112c18-4 18 22 12 42-8-6-10-20-14-30Z" fill={hair} /> : null}
      <Path d="M42 194c0-26 16-38 38-38s38 12 38 38Z" fill={cloth} />
      <Path d="M72 142h16v16c0 5-16 5-16 0Z" fill={skin} />
      {sari ? <Path d="M66 158c14 10 34 18 48 36h-12C90 180 72 170 60 162Z" fill={edge} /> : <Path d="M70 156 80 170l10-14 5 2-15 20-15-20Z" fill={edge} />}
      <Ellipse cx={80} cy={128} rx={18} ry={20} fill={skin} />
      <Path
        d={who === "kavin" || who === "ravi" ? "M61 126c-3-26 41-26 38 0-3-8-6-11-12-12-8 3-18 3-22 1-2 3-3 6-4 11Z" : "M61 128c-3-28 41-28 38 0-3-9-9-14-19-17-10 3-16 8-19 17Z"}
        fill={hair}
      />
      <Circle cx={73} cy={128} r={1.900} fill={c.ink} />
      <Circle cx={87} cy={128} r={1.900} fill={c.ink} />
      {who === "asha" ? (
        <G>
          <Circle cx={73} cy={128} r={6} fill="none" stroke={c.ink} strokeWidth={1.500} />
          <Circle cx={87} cy={128} r={6} fill="none" stroke={c.ink} strokeWidth={1.500} />
          <Line x1={79} x2={81} y1={128} y2={128} stroke={c.ink} strokeWidth={1.500} />
        </G>
      ) : null}
      {who === "asha" || who === "rupa" ? <Circle cx={80} cy={119.500} r={2.200} fill="#D3222E" /> : null}
      {talking ? <Ellipse cx={80} cy={139} rx={4.500} ry={3.600} fill="#6B1F22" /> : <Path d="M74 137c3 4 9 4 12 0" fill="none" stroke="#6B1F22" strokeWidth={2} strokeLinecap="round" />}
    </G>
  );
}
