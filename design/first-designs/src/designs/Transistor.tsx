/**
 * Transistor. The app is a radio. Every relative is a station, and the needle is always
 * pointing at somebody. Turn the dial to choose whom to hear.
 */
import { useMemo, useRef, useState, type ReactNode } from "react";
import { Animated, Easing, Platform, View, type ViewProps, type ViewStyle } from "react-native";
import Svg, { Circle, Defs, G, Line, Path, Pattern, Rect } from "react-native-svg";
import { CALL, FAMILY, LANGUAGE, ME, MEMBERS, NOTES, PROMPT, SHOW, clock, segmentsFor, type MemberId } from "../show/family";
import { useGlide, useRecorder, useShow, useTalk, type Show } from "../show/hooks";
import { Art, Icon, Tap, WIDE, Words, makeSay, type DesignProps, type IconName, type Screen } from "../ui/kit";

const c = {
  body: "#C62B22",
  edge: "#9E2019",
  deep: "#54100C",
  glass: "#FFE39A",
  glassInk: "#3B0D08",
  key: "#FFFFFF",
  keyEdge: "#C9BDBB",
  soft: "#FFE3DD",
  call: "#0C6B3C",
};

const Say = makeSay(
  {
    en: { text: "Jost_500Medium", bold: "Jost_700Bold" },
    hi: { text: "Hind_500Medium", bold: "Hind_700Bold" },
    ta: { text: "Catamaran_500Medium", bold: "Catamaran_700Bold" },
    bn: { text: "HindSiliguri_500Medium", bold: "HindSiliguri_700Bold" },
    te: { text: "AnekTelugu_700Bold", bold: "AnekTelugu_700Bold" },
  },
  c.key,
);

type Station = "show" | MemberId;
const STATIONS: Station[] = ["asha", "kavin", "show", "rupa", "ravi", "meera"];
const nameOf = (s: Station) => (s === "show" ? "Today's show" : s === ME.id ? "You" : MEMBERS[s].relation);
const letterOf = (s: Station) => (s === "show" ? "FM" : LANGUAGE[MEMBERS[s].lang].letter);

export function Transistor({ start, width, height, top, bottom, scale, held }: DesignProps) {
  const [screen, setScreen] = useState<Screen>(start);
  const [station, setStation] = useState<Station>(start === "call" ? "rupa" : start === "record" ? "meera" : "show");
  const [spoke, setSpoke] = useState(false);
  const segments = useMemo(() => segmentsFor("en"), []);
  const show = useShow(segments, start === "listen" ? 2 : 0, () => {
    setStation("rupa");
    setScreen("call");
  });
  const wide = width >= WIDE;

  const go = (to: Screen) => {
    if (to !== "listen") show.pause();
    if (to === "record") setStation("meera");
    if (to === "call") setStation("rupa");
    setScreen(to);
  };
  const hear = (who: Station) => {
    show.jump(who === "show" ? 0 : segments.findIndex((s) => s.who === who && s.kind === "real"));
    setScreen("listen");
  };

  const onAir: Station = screen === "listen" ? (show.segment.who ?? "show") : station;
  const dial = (
    <Dial
      station={onAir}
      width={width - (wide ? 96 : 32)}
      height={wide ? 190 : screen === "home" ? 218 : 150}
      wide={wide}
      scale={scale}
      spoke={spoke}
      onTune={(to) => {
        if (screen === "listen") {
          if (to === "ravi" || to === "meera") return;
          show.jump(to === "show" ? 0 : segments.findIndex((s) => s.who === to && s.kind === "real"), show.playing);
        } else {
          setStation(to);
          setScreen("home");
        }
      }}
    />
  );

  const back = screen === "home" ? null : () => go("home");
  return (
    <View style={{ width, height, backgroundColor: c.body, paddingTop: top, paddingBottom: bottom + (wide ? 28 : 12) }}>
      <View style={{ paddingHorizontal: wide ? 48 : 16, flexDirection: "row", alignItems: "center", height: wide ? 76 : 56 }}>
        {back ? (
          <Tap label="Back to the dial" onPress={back} style={{ justifyContent: "center", marginRight: 4 }}>
            <Icon name="back" color={c.key} />
          </Tap>
        ) : null}
        <Say size={wide ? 30 : 24} bold style={{ flex: 1 }}>
          Ghar FM
        </Say>
        <Say size={15} color={c.soft}>
          {FAMILY}
        </Say>
      </View>
      <View style={{ paddingHorizontal: wide ? 48 : 16 }}>{dial}</View>
      {wide ? (
        <View style={{ flex: 1, flexDirection: "row", paddingHorizontal: 48, paddingTop: 28, gap: 40 }}>
          <Grille style={{ width: width * 0.26 }} />
          <View style={{ flex: 1 }}>
            <Panel {...{ screen, station, show, hear, go, held, setStation, wide, spoke }} onSent={() => setSpoke(true)} />
          </View>
        </View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 18 }}>
          <Panel {...{ screen, station, show, hear, go, held, setStation, wide, spoke }} onSent={() => setSpoke(true)} />
        </View>
      )}
    </View>
  );
}

type PanelProps = {
  screen: Screen;
  station: Station;
  setStation: (to: Station) => void;
  show: Show;
  hear: (who: Station) => void;
  go: (to: Screen) => void;
  held?: boolean;
  wide: boolean;
  spoke: boolean;
  onSent: () => void;
};

function Panel(props: PanelProps) {
  if (props.screen === "record") return <Speak go={props.go} hear={props.hear} held={!!props.held} wide={props.wide} onSent={props.onSent} />;
  if (props.screen === "listen") return <OnAir show={props.show} go={props.go} wide={props.wide} />;
  if (props.screen === "call") return <Ring hear={props.hear} wide={props.wide} />;
  return <Tuned {...props} />;
}

/** What the tuned station has to offer, and one key to press. */
function Tuned({ station, setStation, hear, go, wide, spoke }: PanelProps) {
  const [asked, setAsked] = useState(false);
  const note = station === "asha" || station === "kavin" || station === "rupa" ? NOTES[station] : null;
  const member = station === "show" ? null : MEMBERS[station];
  const turn = useGlide(STATIONS.indexOf(station));
  const step = (by: number) => setStation(STATIONS[(STATIONS.indexOf(station) + by + STATIONS.length) % STATIONS.length]!);

  const about =
    station === "show"
      ? SHOW.title
      : note
        ? note.en
        : station === "ravi"
          ? "Only static here. Ravi Chacha has not spoken this week."
          : spoke
            ? "You are on the air. Everyone hears you in their own language."
            : "Your station is quiet. Nobody has heard you this week.";
  const small =
    station === "show"
      ? "3 voices, 1 minute, in English"
      : member!.spoke
        ? `Spoke ${member!.spoke} in ${LANGUAGE[member!.lang].english}`
        : station === "meera" && spoke
          ? "Spoke today in English"
          : `Speaks ${LANGUAGE[member!.lang].english}`;

  return (
    <View style={{ flex: 1 }}>
      <Say h={1} size={wide ? 52 : 42} bold>
        {nameOf(station)}
      </Say>
      <Say size={17} color={c.soft} style={{ marginTop: 2 }}>
        {small}
      </Say>
      <Say size={wide ? 26 : 23} lead={1.28} style={{ marginTop: 10, minHeight: wide ? 0 : 90, maxWidth: 720 }}>
        {about}
      </Say>

      {wide ? <View style={{ flex: 1 }} /> : (
        <View style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: 16, marginVertical: 12 }}>
          <Grille style={{ flex: 1, alignSelf: "stretch" }} />
          <View style={{ alignItems: "center" }}>
            <Animated.View
              style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 5], outputRange: ["-100deg", "100deg"] }) }] }}
            >
              <Knob size={136} />
            </Animated.View>
            <View style={{ flexDirection: "row", gap: 24, marginTop: 6 }}>
              <Tap label="Previous station" onPress={() => step(-1)} style={center}>
                <Icon name="back" size={26} color={c.key} />
              </Tap>
              <Tap label="Next station" onPress={() => step(1)} style={[center, { transform: [{ scaleX: -1 }] }]}>
                <Icon name="back" size={26} color={c.key} />
              </Tap>
            </View>
          </View>
        </View>
      )}

      <View style={{ flexDirection: "row", gap: 12 }}>
        {station === "meera" ? (
          <Key icon="mic" label={spoke ? "Speak again" : "Speak now"} onPress={() => go("record")} />
        ) : station === "ravi" ? (
          <Key icon={asked ? "check" : "mic"} label={asked ? "Ravi Chacha has been asked" : "Ask Ravi Chacha to speak"} onPress={() => setAsked(true)} />
        ) : (
          <>
            <Key icon="play" label={station === "show" ? "Play the show" : `Hear ${nameOf(station)}`} onPress={() => hear(station)} />
            {station === "show" ? <Key icon="mic" label="Speak" slim onPress={() => go("record")} /> : null}
          </>
        )}
      </View>
    </View>
  );
}

function OnAir({ show, go, wide }: { show: Show; go: (to: Screen) => void; wide: boolean }) {
  const { segment } = show;
  const note = segment.who && segment.kind !== "host" && segment.kind !== "outro" ? NOTES[segment.who] : null;
  const member = segment.who ? MEMBERS[segment.who] : null;
  return (
    <View style={{ flex: 1 }}>
      <Say h={1} size={wide ? 46 : 38} bold>
        {note ? member!.relation : "Your host"}
      </Say>
      <Say size={17} color={c.soft} style={{ marginTop: 2 }}>
        {segment.kind === "real"
          ? `Own voice, in ${LANGUAGE[segment.lang].english}`
          : segment.kind === "yours"
            ? "The same words, in English"
            : "Ghar FM, in English"}
      </Say>
      <View style={{ flex: 1, justifyContent: "center", gap: 16, paddingVertical: 10 }}>
        {note ? (
          <>
            <Say lang={member!.lang} size={segment.kind === "real" ? (wide ? 38 : 31) : wide ? 25 : 21} lead={1.5}>
              <Words text={note.own} into={segment.kind === "real" ? show.into : 1} on={segment.kind === "real" ? c.key : c.soft} off="#FAB9B0" />
            </Say>
            {segment.kind === "yours" ? (
              <Say size={wide ? 38 : 31} bold lead={1.25}>
                <Words text={note.en} into={show.into} on={c.key} off="#FAB9B0" />
              </Say>
            ) : null}
          </>
        ) : (
          <Say size={wide ? 38 : 31} bold lead={1.25}>
            <Words text={segment.text} into={show.into} on={c.key} off="#FAB9B0" />
          </Say>
        )}
      </View>
      <View>
        <Bars show={show} />
        <View style={{ flexDirection: "row", gap: 12, marginTop: 14 }}>
          <Key icon="prev" label="Back" hideLabel slim onPress={show.prev} />
          <Key icon={show.playing ? "pause" : "play"} label={show.playing ? "Pause" : "Play"} onPress={show.toggle} />
          <Key icon="next" label="Next" hideLabel slim onPress={show.next} />
        </View>
      </View>
      {wide ? null : (
        <Tap label="Skip to the call" onPress={() => go("call")} style={[center, { marginTop: 4 }]}>
          <Say size={16} style={{ textDecorationLine: "underline" }}>
            Skip to the call
          </Say>
        </Tap>
      )}
    </View>
  );
}

function Speak({ go, hear, held, wide, onSent }: { onSent: () => void; go: (to: Screen) => void; hear: (s: Station) => void; held: boolean; wide: boolean }) {
  const rec = useRecorder(held, onSent);
  const needle = useGlide(rec.level, 120);
  const on = rec.state === "recording";
  const meter = (
    <View style={{ flex: wide ? undefined : 1, justifyContent: "center", alignItems: "center", paddingVertical: 8 }}>
      <Art style={{ width: 340, height: 214 }}>
        <Svg width={340} height={214} viewBox="0 0 340 214">
          <Rect x={0} y={0} width={340} height={214} rx={18} fill={c.deep} />
          <Rect x={8} y={8} width={324} height={198} rx={12} fill={on ? c.glass : "#D9B66A"} />
          <Path d="M52 118a150 150 0 0 1 236 0" fill="none" stroke={c.glassInk} strokeWidth={3} />
          <Path d="M231 76a150 150 0 0 1 57 42" fill="none" stroke={c.body} strokeWidth={9} />
          {Array.from({ length: 11 }, (_, i) => {
            const a = ((-52 + i * 10.4) * Math.PI) / 180;
            const r = i % 5 ? 160 : 168;
            return (
              <Line
                key={i}
                x1={170 + Math.sin(a) * 150} y1={210 - Math.cos(a) * 150}
                x2={170 + Math.sin(a) * r} y2={210 - Math.cos(a) * r}
                stroke={c.glassInk} strokeWidth={3}
              />
            );
          })}
        </Svg>
        <Animated.View
          style={{
            position: "absolute", left: 168, top: 54, width: 4, height: 300,
            transform: [{ rotate: needle.interpolate({ inputRange: [0, 1], outputRange: ["-50deg", "50deg"] }) }],
          }}
        >
          <View style={{ width: 4, height: 118, backgroundColor: c.body }} />
        </Animated.View>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 62, alignItems: "center" }}>
          <View style={{ backgroundColor: c.deep, width: 340, height: 62, borderBottomLeftRadius: 18, borderBottomRightRadius: 18, alignItems: "center", justifyContent: "center" }}>
            <Say size={24} bold color={c.glass}>
              {on ? `${rec.left} seconds left` : rec.state === "idle" ? "28 seconds" : rec.state === "review" ? "Recorded" : "On air"}
            </Say>
          </View>
        </View>
      </Art>
    </View>
  );
  const words = (
    <View style={{ flex: 1 }}>
      <Say h={1} size={wide ? 42 : 34} bold>
        {rec.state === "review" ? "Got it. Send this one?" : rec.state === "sent" ? "Sent. You are on the show." : PROMPT.en}
      </Say>
      <Say size={17} color={c.soft} style={{ marginTop: 4 }}>
        {rec.state === "review"
          ? `${rec.said} seconds recorded`
          : rec.state === "sent"
            ? "Everyone will hear you in their own language."
            : "Speak any language, as you would at the dinner table."}
      </Say>
      {wide ? <View style={{ flex: 1 }} /> : meter}
      {rec.state === "review" ? (
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Key icon="again" label="Again" slim onPress={rec.start} />
          <Key icon="check" label="Send it" onPress={rec.send} />
        </View>
      ) : rec.state === "sent" ? (
        <Row>
          <Key icon="play" label="Play the show" onPress={() => hear("show")} />
        </Row>
      ) : (
        <Row>
          <Key icon={on ? "stop" : "mic"} label={on ? "Stop" : "Start speaking"} onPress={on ? rec.stop : rec.start} />
        </Row>
      )}
      <Tap label={rec.state === "sent" ? "Back to the dial" : "Not now"} onPress={() => go("home")} style={[center, { marginTop: 8, alignSelf: wide ? "flex-start" : "center" }]}>
        <Say size={16} style={{ textDecorationLine: "underline" }}>
          {rec.state === "sent" ? "Back to the dial" : "Not now"}
        </Say>
      </Tap>
    </View>
  );
  return wide ? (
    <Beside>
      {words}
      {meter}
    </Beside>
  ) : (
    words
  );
}

function Ring({ hear, wide }: { hear: (s: Station) => void; wide: boolean }) {
  const { talk, call, yes, later } = useTalk();
  const knob = (
    <View style={{ flex: wide ? undefined : 1, minWidth: 236, alignItems: "center", justifyContent: "center" }}>
      {talk === "ask" || talk === "later" ? (
        <Tap label="Call Rupa Mashi" onPress={call} style={{ width: 236, height: 236 }} pressed={{ transform: [{ scale: 0.96 }] }}>
          <Art style={{ position: "absolute" }}>
            <Knob size={236} face={c.call} />
          </Art>
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 6 }}>
            <Icon name="phone" size={62} color={c.key} />
            <Say size={24} bold>
              Call now
            </Say>
          </View>
        </Tap>
      ) : (
        <Art>
          <Knob size={170} />
        </Art>
      )}
    </View>
  );
  const words = (
    <View style={{ flex: 1 }}>
      <Say h={1} size={wide ? 52 : 44} bold>
        {talk === "ask" ? CALL.who.relation : talk === "yes" ? "Lovely." : "Did you talk?"}
      </Say>
      <Say size={wide ? 26 : 23} lead={1.3} style={{ marginTop: 8, minHeight: wide ? 0 : 92 }}>
        {talk === "ask"
          ? CALL.reason
          : talk === "yes"
            ? `That makes ${CALL.callsThisWeek + 1} calls home this week.`
            : talk === "later"
              ? "No hurry. She stays tuned in here until you are ready."
              : "This is a sample family, so nothing was dialled. In your own, this rings her phone."}
      </Say>
      {wide ? <View style={{ flex: 1 }} /> : knob}
      {talk === "called" ? (
        <View style={{ flexDirection: "row", gap: 12 }}>
          <Key label="Not yet" onPress={later} />
          <Key label="Yes, we did" onPress={yes} />
        </View>
      ) : (
        <Row>
          <Key icon="again" label="Hear the show again" onPress={() => hear("show")} />
        </Row>
      )}
    </View>
  );
  return wide ? (
    <Beside>
      {words}
      {knob}
    </Beside>
  ) : (
    words
  );
}

// ---------------------------------------------------------------------------
// The parts of the radio
// ---------------------------------------------------------------------------

/** The needle passes behind the names, so nobody is crossed out. */
const plate = { backgroundColor: c.glass, paddingHorizontal: 4 } as const;
const center = { alignItems: "center", justifyContent: "center" } as const;
const Beside = ({ children }: { children: ReactNode }) => <View style={{ flex: 1, flexDirection: "row", gap: 40 }}>{children}</View>;
const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: "row" }}>{children}</View>;

/** A key that goes down when you press it. */
function Key(props: { icon?: IconName; label: string; hideLabel?: boolean; slim?: boolean; onPress: () => void }) {
  const { icon, label, hideLabel, slim, onPress } = props;
  return (
    <Tap
      label={label}
      onPress={onPress}
      style={{
        flexGrow: slim ? 0 : 1, flexShrink: 1, flexBasis: slim ? "auto" : 0, minWidth: hideLabel ? 76 : 0,
        minHeight: 68, borderRadius: 12, backgroundColor: c.key, paddingHorizontal: 16, marginBottom: 6,
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
        boxShadow: `0px 6px 0px ${c.keyEdge}, 0px 10px 0px ${c.edge}`,
      }}
      pressed={{ transform: [{ translateY: 5 }], boxShadow: `0px 1px 0px ${c.keyEdge}, 0px 5px 0px ${c.edge}` }}
    >
      {icon ? <Icon name={icon} size={26} color={c.glassInk} /> : null}
      {hideLabel ? null : (
        <Say size={20} bold lead={1.15} color={c.glassInk} style={{ flexShrink: 1 }}>
          {label}
        </Say>
      )}
    </Tap>
  );
}

function Knob({ size, face = "#F3EDEC" }: { size: number; face?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Circle cx={100} cy={104} r={96} fill={c.edge} />
      <Circle cx={100} cy={98} r={96} fill={c.deep} />
      {Array.from({ length: 40 }, (_, i) => (
        <Line key={i} x1={100} y1={4} x2={100} y2={14} stroke={c.body} strokeWidth={3} transform={`rotate(${i * 9} 100 98)`} />
      ))}
      <Circle cx={100} cy={98} r={80} fill={face} />
      {face === "#F3EDEC" ? <Rect x={95} y={24} width={10} height={42} rx={5} fill={c.body} /> : null}
    </Svg>
  );
}

let made = 0;
function Grille({ style }: { style?: object }) {
  const [id] = useState(() => `grille${made++}`);
  return (
    <Art style={[{ minHeight: 60, borderRadius: 16, overflow: "hidden", backgroundColor: c.edge }, style]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width={16} height={16} patternUnits="userSpaceOnUse">
            <Circle cx={8} cy={8} r={4.6} fill={c.deep} />
          </Pattern>
        </Defs>
        <Rect x={0} y={0} width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </Art>
  );
}

/** How far the show has got, one groove for each piece. */
function Bars({ show }: { show: Show }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <View aria-hidden style={{ flex: 1, flexDirection: "row", gap: 3, height: 10 }}>
        {show.segments.map((s, i) => (
          <View key={i} style={{ flex: s.secs, backgroundColor: c.deep, borderRadius: 5, overflow: "hidden" }}>
            <View
              style={{
                height: 10, backgroundColor: c.glass,
                width: i < show.index ? "100%" : i === show.index ? `${Math.round(show.into * 100)}%` : "0%",
              }}
            />
          </View>
        ))}
      </View>
      <Say size={16}>{clock(show.total - show.at)} left</Say>
    </View>
  );
}

const GAP = 158;
/** In a browser, a sideways swipe on the dial turns the dial and does not scroll the page. */
const sideways = Platform.OS === "web" ? ({ touchAction: "pan-y" } as ViewStyle) : null;
type DialProps = { station: Station; width: number; height: number; wide: boolean; scale: number; spoke: boolean; onTune: (to: Station) => void };

/** On a phone the scale slides under the needle. On a wide screen the needle slides over the scale. */
function Dial({ station, width, height, wide, scale, spoke, onTune }: DialProps) {
  const at = STATIONS.indexOf(station);
  const glide = useGlide(at);
  const gap = wide ? width / STATIONS.length : GAP;
  const [drag] = useState(() => new Animated.Value(0));
  const from = useRef({ x: 0, y: 0 });
  const letGo = () =>
    // At the pace the dial glides, so the two add up to one smooth move.
    Animated.timing(drag, { toValue: 0, duration: 550, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  const hand: ViewProps = {
    onStartShouldSetResponderCapture: ({ nativeEvent: e }) => {
      from.current = { x: e.pageX, y: e.pageY };
      return false;
    },
    // Takes over from the names only once it is clearly a sideways drag.
    onMoveShouldSetResponderCapture: ({ nativeEvent: e }) => {
      const across = Math.abs(e.pageX - from.current.x);
      return across > 6 && across > Math.abs(e.pageY - from.current.y);
    },
    onResponderTerminationRequest: () => false,
    onResponderMove: ({ nativeEvent: e }) => drag.setValue((e.pageX - from.current.x) / scale),
    onResponderRelease: ({ nativeEvent: e }) => {
      const to = Math.round(at - (e.pageX - from.current.x) / scale / GAP);
      letGo();
      onTune(STATIONS[Math.max(0, Math.min(STATIONS.length - 1, to))]!);
    },
    onResponderTerminate: letGo,
  };

  const full = gap * STATIONS.length;
  const move = glide.interpolate({ inputRange: [0, 1], outputRange: [width / 2 - gap / 2, width / 2 - gap / 2 - gap] });
  const big = height > 180;
  return (
    <View style={{ height, borderRadius: 20, backgroundColor: c.deep, padding: 8 }}>
      <View {...(wide ? null : hand)} style={[{ flex: 1, borderRadius: 13, backgroundColor: c.glass, overflow: "hidden" }, sideways]}>
        {/* Behind the names, as in a real set, so it never covers a letter. */}
        <Animated.View
          aria-hidden
          pointerEvents="none"
          style={{
            position: "absolute", top: 0, bottom: 0, width: 5, backgroundColor: c.body,
            left: wide
              ? glide.interpolate({ inputRange: [0, 1], outputRange: [gap / 2 - 10.5, gap * 1.5 - 10.5] })
              : width / 2 - 10.5,
          }}
        />
        <Animated.View
          style={{ position: "absolute", top: 0, bottom: 0, left: -8, width: full, transform: wide ? [] : [{ translateX: Animated.add(move, drag) }] }}
        >
          <Art style={{ position: "absolute", left: 0, top: 0 }}>
            <Svg width={full} height={34}>
              <G>
                {Array.from({ length: STATIONS.length * 10 }, (_, i) => (
                  <Line
                    key={i} x1={(i * gap) / 10} x2={(i * gap) / 10} y1={0} y2={i % 10 === 5 ? 30 : i % 5 === 0 ? 20 : 12}
                    stroke={c.glassInk} strokeWidth={i % 10 === 5 ? 4 : 2}
                  />
                ))}
              </G>
            </Svg>
          </Art>
          <View style={{ flex: 1, flexDirection: "row", paddingTop: 34 }}>
            {STATIONS.map((s) => {
              const quiet = s === "ravi" || (s === "meera" && !spoke);
              const here = s === station;
              return (
                <Tap
                  key={s}
                  label={`Tune to ${nameOf(s)}`}
                  aria-current={here ? "true" : undefined}
                  onPress={() => onTune(s)}
                  style={{ width: gap, alignItems: "center", justifyContent: "center" }}
                >
                  <Say
                    lang={s === "show" ? "en" : MEMBERS[s].lang}
                    bold size={big ? 62 : 42} lead={1.3} color={quiet ? "#8A5A22" : c.glassInk}
                    style={plate}
                  >
                    {letterOf(s)}
                  </Say>
                  <Say size={17} bold lead={1.2} color={quiet ? "#7A4C18" : c.glassInk} style={plate}>
                    {nameOf(s)}
                  </Say>
                </Tap>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </View>
  );
}
