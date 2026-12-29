/** The few pieces every screen is made of. */
import { LinearGradient } from "expo-linear-gradient";
import { router, useIsFocused } from "expo-router";
import { useEffect, useState, type ReactNode } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch as SystemSwitch, Text, TextInput, View, type PressableProps, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle } from "react-native";
import Animated, { Easing, FadeIn, FadeOut, interpolateColor, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming, LinearTransition } from "react-native-reanimated";
import { feel } from "../lib/feel";
import { tr, useWords } from "../lib/words";
import { Glass, LOOK, Panes } from "./glass";
import { Icon, type IconName } from "./icons";
import { useScroller } from "../tour/spot";
import { C, FONT, GROUND, useScreen, WIDEST, widthOf } from "./theme";

const web = Platform.OS === "web";
/** Real glass has its own answer to a finger, and it must not be faded, so our own movements leave it alone. */
const real = LOOK === "native";

/** What stands between two tags, as one text, so that it can be found in the other language. */
const oneText = (children: ReactNode): ReactNode => (typeof children === "string" ? tr(children) : Array.isArray(children) && children.every((part) => typeof part === "string" || typeof part === "number" || part === null || part === false) ? tr(children.filter((part) => part !== null && part !== false).join("")) : children);
/** All text in the app, in the language of the person who reads it. `raw` is for what people said themselves. */
export function T({ s = 15, w = 400, c = C.ink, raw, style, children, ...rest }: TextProps & { s?: number; w?: 400 | 500 | 600 | 700; c?: string; raw?: boolean; style?: StyleProp<TextStyle> }) {
  const indian = useWords() !== "en-IN", line = Math.round(s * (s > 24 ? 1.16 : 1.38)), given = StyleSheet.flatten(style)?.lineHeight;
  // Signs above and below the letters need taller lines, and letters that hang together can't be moved closer.
  const tall = indian ? { lineHeight: Math.max(given ?? 0, Math.round(s * (s > 24 ? 1.34 : 1.45))), letterSpacing: 0 } : null;
  return <Text {...rest} style={[{ fontFamily: FONT[w], fontSize: s, lineHeight: line, color: c, letterSpacing: s > 24 ? -0.5 : s > 18 ? -0.25 : 0 }, style, tall]}>{raw ? children : oneText(children)}</Text>;
}

/** Gives under the finger and springs back. Real glass does that by itself, so there it is `still`. */
export function Press({ children, style, onPress, quiet, still, radius, fill, ...rest }: Omit<PressableProps, "style" | "children"> & { style?: StyleProp<ViewStyle>; children?: ReactNode; quiet?: boolean; still?: boolean; /** How round it is. With it a soft shade comes up under the finger. */ radius?: number; /** What is inside gets as high as the row it stands in. */ fill?: boolean }) {
  const down = useSharedValue(0), over = useSharedValue(0);
  useWords();
  // A mouse lifts it a little before it is pressed, so that a computer also shows what answers.
  const give = useAnimatedStyle(() => ({ transform: [{ translateY: -2 * over.value * (1 - down.value) }, { scale: 1 - down.value * 0.035 }] }));
  const shade = useAnimatedStyle(() => ({ opacity: down.value * 0.1 }));
  return (
    <Animated.View style={[give, style, rest.disabled && !still ? { opacity: 0.55 } : null]}>
      <Pressable
        accessibilityRole="button" {...rest} style={fill ? { flex: 1 } : undefined} accessibilityLabel={rest.accessibilityLabel && tr(rest.accessibilityLabel)}
        onHoverIn={() => { if (!still && !rest.disabled) over.value = withTiming(1, { duration: 140 }); }}
        onHoverOut={() => { over.value = withTiming(0, { duration: 180 }); }}
        onPressIn={() => { if (!still) down.value = withTiming(1, { duration: 90 }); }}
        onPressOut={() => { if (!still) down.value = withSpring(0, { stiffness: 420, damping: 17, mass: 0.7 }); }}
        onPress={(event) => { if (!quiet) feel.tap(); onPress?.(event); }}
      >{children}{radius && !still ? <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: radius, backgroundColor: C.ink, zIndex: 2 }, shade]} /> : null}</Pressable>
    </Animated.View>
  );
}

type Tone = "dark" | "light" | "pink" | "call" | "red" | "warn";
/** Glass needs a stronger pink than a flat surface to look pink. */
export const ROSE = LOOK === "solid" ? C.blush : "#FFBFD4";
const TONES: Record<Tone, { tint?: string; fg: string }> = {
  dark: { tint: C.ink, fg: "#FFFFFF" }, light: { fg: C.ink }, pink: { tint: ROSE, fg: "#9C1548" }, call: { tint: C.call, fg: "#FFFFFF" }, red: { tint: C.red, fg: "#FFFFFF" }, warn: { fg: "#B3172F" },
};
const FLAT = LOOK === "solid" ? { boxShadow: "none" } : null;
type BtnProps = { label: string; tone?: Tone; icon?: IconName; small?: boolean; onPress: () => void; disabled?: boolean; /** It is at work. The dots stand where the words were, so nothing around it moves. */ busy?: boolean; style?: StyleProp<ViewStyle>; accessibilityLabel?: string };
export function Btn({ label, tone = "dark", icon, small, onPress, disabled, busy, style, accessibilityLabel }: BtnProps) {
  const high = small ? 44 : 54, off = real && disabled, tint = off ? undefined : TONES[tone].tint, fg = off ? "#8B8599" : TONES[tone].fg;
  return (
    <Press radius={high / 2} onPress={onPress} disabled={disabled || busy} still={real || busy} accessibilityState={{ busy, disabled: disabled || busy }} accessibilityLabel={accessibilityLabel ?? label} style={style}>
      <Glass radius={high / 2} tint={tint} interactive={!disabled} style={tone === "pink" ? FLAT : null}>
        <View style={{ minHeight: high, paddingHorizontal: small ? 17 : 20, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, opacity: busy ? 0 : 1 }}>
          {icon ? <Icon name={icon} size={small ? 18 : 20} color={fg} /> : null}
          <T s={small ? 15 : 16.5} w={600} c={fg} numberOfLines={2} style={{ textAlign: "center", flexShrink: 1 }}>{label}</T>
        </View>
        {busy ? <View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }]}><Dots color={fg} /></View> : null}
      </Glass>
    </Press>
  );
}
/** A round glass button with only a picture on it. */
export function Round({ icon, label, size = 44, tint, quiet, onPress }: { icon: IconName; label: string; size?: number; tint?: string; quiet?: boolean; onPress: () => void }) {
  return (
    <Press still={real} quiet={quiet} radius={size / 2} onPress={onPress} accessibilityLabel={label}>
      <Glass radius={size / 2} tint={tint} interactive style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}><Icon name={icon} size={Math.round(size * 0.46)} color={tint ? "#FFFFFF" : C.ink} /></Glass>
    </Press>
  );
}
/** A small glass label inside something that can be pressed as a whole. */
export const Pill = ({ label, high = 44 }: { label: string; high?: number }) => (
  <Glass radius={high / 2} tint={ROSE} style={[{ height: high, paddingHorizontal: high * 0.39, justifyContent: "center" }, FLAT]}><T w={600} c="#9C1548">{label}</T></Glass>
);

/** What you read lies on this. It is a plain surface on purpose: the glass is for what you press. */
export const Card = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[{ borderRadius: 26, padding: 17, backgroundColor: LOOK === "solid" ? "#FFFFFF" : "rgba(255,255,255,0.88)", boxShadow: "0 4px 16px rgba(138,31,74,0.12)" }, style]}>{children}</View>
);

export function Chips<V extends string>({ options, on, onPick, many, raw }: { options: { value: V; label: string }[]; on: readonly V[]; onPick: (value: V) => void; many?: boolean; /** Names of languages stay in their own letters. */ raw?: boolean }) {
  return (
    <Panes accessibilityRole={many ? undefined : "radiogroup"} style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map(({ value, label }) => <Chip key={value} label={label} on={on.includes(value)} many={many} raw={raw} onPress={() => onPick(value)} />)}
    </Panes>
  );
}
function Chip({ label, on, many, raw, onPress }: { label: string; on: boolean; many?: boolean; raw?: boolean; onPress: () => void }) {
  const k = useSharedValue(on ? 1 : 0);
  useWords();
  useEffect(() => { k.value = withTiming(on ? 1 : 0, { duration: 180 }); }, [k, on]);
  const dark = useAnimatedStyle(() => ({ opacity: k.value }));
  const ink = useAnimatedStyle(() => ({ color: interpolateColor(k.value, [0, 1], [C.ink, "#FFFFFF"]) }));
  return (
    <Press still={real} radius={22} onPress={onPress} accessibilityRole={many ? "checkbox" : "radio"} accessibilityState={{ checked: on }} aria-checked={on}>
      <Glass radius={22} interactive tint={real && on ? C.ink : undefined} style={[{ minHeight: 44, paddingHorizontal: 17, justifyContent: "center" }, LOOK === "solid" ? { boxShadow: "0 0 0 1px rgba(26,22,38,0.10)" } : null]}>
        {/* Real glass changes its own colour. Elsewhere a dark pane fades in on the clear one. */}
        {real ? null : <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, dark]}><Glass radius={22} tint={C.ink} style={{ flex: 1 }} /></Animated.View>}
        <Animated.Text style={[{ fontFamily: FONT[500], fontSize: 15.5, zIndex: 1 }, ink]}>{raw ? label : tr(label)}</Animated.Text>
      </Glass>
    </Press>
  );
}

/** One of two or three things. The dark pill slides to the one you press. */
export function Pick<V extends string>({ options, on, onPick, label }: { options: { value: V; label: string }[]; on: V; onPick: (value: V) => void; /** What is chosen here, for a screen reader. */ label?: string }) {
  const [wide, setWide] = useState(0), at = Math.max(0, options.findIndex((one) => one.value === on)), cell = Math.max(0, wide - 8) / options.length, x = useSharedValue(at);
  useWords();
  useEffect(() => { x.value = withSpring(at, { stiffness: 320, damping: 30 }); }, [at, x]);
  const pill = useAnimatedStyle(() => ({ width: cell, transform: [{ translateX: x.value * cell }] }));
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label && tr(label)} onLayout={(event) => setWide(event.nativeEvent.layout.width)} style={{ flexDirection: "row", padding: 4, borderRadius: 26, backgroundColor: "#FFFFFF", boxShadow: "0 0 0 1px rgba(26,22,38,0.10)" }}>
      {wide ? <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 4, top: 4, bottom: 4, borderRadius: 22, backgroundColor: C.ink }, pill]} /> : null}
      {options.map((one) => (
        <Press key={one.value} fill accessibilityRole="radio" accessibilityLabel={one.label} accessibilityState={{ checked: one.value === on }} aria-checked={one.value === on} onPress={() => onPick(one.value)} style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flex: 1, minHeight: 44, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" }}><T w={600} c={one.value === on ? "#FFFFFF" : C.ink} numberOfLines={2} style={{ textAlign: "center" }}>{one.label}</T></View>
        </Press>
      ))}
    </View>
  );
}

/** A card that leads to another page. All of them have the same height, icon and arrow. */
export function Way({ icon, tint = C.deep, title, about, onPress, style }: { icon: IconName; tint?: string; title: string; about?: string; onPress: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Press radius={24} accessibilityLabel={title} onPress={onPress} style={style}>
      <Card style={{ minHeight: 72, borderRadius: 24, paddingVertical: 13, paddingHorizontal: 15, flexDirection: "row", alignItems: "center", gap: 13 }}>
        <Badge icon={icon} tint={tint} size={40} />
        <View style={{ flex: 1 }}><T s={16} w={600}>{title}</T>{about ? <T s={14} c={C.grey}>{about}</T> : null}</View>
        <Icon name="next" size={20} color={C.grey} />
      </Card>
    </Press>
  );
}
/** A picture in a coloured circle. */
export const Badge = ({ icon, tint, size = 42 }: { icon: IconName; tint: string; size?: number }) => (
  <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center", backgroundColor: tint, boxShadow: "inset 0 1.5px 1px rgba(255,255,255,0.5), 0 3px 7px rgba(74,16,43,0.22)" }}><Icon name={icon} size={Math.round(size / 2)} color="#FFFFFF" /></View>
);

export function Field({ style, ...rest }: TextInputProps) {
  const [on, setOn] = useState(false);
  useWords();
  return (
    <TextInput
      placeholderTextColor="#726C81" autoCorrect={false} {...rest} placeholder={rest.placeholder && tr(rest.placeholder)} accessibilityLabel={rest.accessibilityLabel && tr(rest.accessibilityLabel)}
      onFocus={() => setOn(true)} onBlur={() => setOn(false)}
      style={[{ height: 54, borderRadius: 17, backgroundColor: "#FFFFFF", borderWidth: 2, borderColor: on ? C.pink : "#DDD8E6", paddingHorizontal: 16, fontSize: 18, fontFamily: FONT[500], color: C.ink }, web ? ({ outlineStyle: "none" } as object) : null, style]}
    />
  );
}

export function Ground() {
  return <LinearGradient colors={[...GROUND.colors]} locations={[...GROUND.locations]} style={StyleSheet.absoluteFill} />;
}

/** Remembers which way the last change of tab went, so that a page comes in from that side. */
export const way = { x: 0 };

/** Lets what scrolls away sink into the pink before it reaches the clock or runs into a button. */
function Fade({ at, high }: { at: "top" | "bottom"; high: number }) {
  const top = at === "top";
  return (
    <LinearGradient
      pointerEvents="none" colors={top ? ["#FFD1E1", "#FFD5E3", "rgba(255,216,229,0)"] : ["rgba(255,236,242,0)", "rgba(255,234,241,0.96)", "#FFE7EF"]} locations={top ? [0, 0.84, 1] : [0, 0.22, 1]}
      style={[{ position: "absolute", left: 0, right: 0, height: high }, top ? { top: 0 } : { bottom: 0 }]} />
  );
}

type PageProps = { children: ReactNode; foot?: ReactNode; head?: ReactNode; scroll?: boolean; tab?: boolean; style?: StyleProp<ViewStyle>; /** How wide it may get on a computer. A form is easier to read when it is narrow. */ span?: number };
/**
 * One screen: a phone-wide column on the pink ground. The ground never moves, only what lies on it. The head and the foot
 * float, and the page slides away beneath them. Native screens move by themselves, so there only tabs are moved here; the
 * web moves both. Under Apple's own tab bar nothing is moved, and the list comes first, because that bar watches it.
 */
export function Page(props: PageProps) {
  const { wide } = useScreen();
  return wide ? <WidePage {...props} /> : props.tab && real ? <SystemPage {...props} /> : <OwnPage {...props} />;
}
/** On a computer nothing floats over the page: the title stands above it, and its buttons come where the reading ends. */
function WidePage({ children, foot, head, tab, span = 620 }: PageProps) {
  const { full } = useScreen(), focused = useIsFocused(), k = useSharedValue(0), scroll = useScroller(focused);
  useEffect(() => { k.value = focused ? withSpring(1, { stiffness: 240, damping: 30 }) : 0; }, [focused, k]);
  const move = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.5), transform: [{ translateY: (1 - k.value) * 14 }] }));
  return (
    <View style={{ flex: 1 }}>
      {tab ? null : <Ground />}
      <Animated.View style={[{ flex: 1 }, move]}>
        <ScrollView {...scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ width: Math.min(full, span), alignSelf: "center", paddingTop: 24, paddingBottom: 56 }}>
          {head ? <View style={{ marginBottom: 14 }}>{head}</View> : null}
          {children}
          {foot ? <View style={{ gap: 10, marginTop: 24 }}>{foot}</View> : null}
        </ScrollView>
      </Animated.View>
    </View>
  );
}
/** Two parts that stand under each other on a phone and beside each other on a computer. `side` is how wide the second one is there. */
export function Cols({ first, second, side = 390, left, gap = 44, style }: { first: ReactNode; second: ReactNode; side?: number; /** The first one is this wide, and the second takes the rest. */ left?: number; gap?: number; style?: StyleProp<ViewStyle> }) {
  const { wide } = useScreen();
  return wide ? <View style={[{ flexDirection: "row", gap, alignItems: "flex-start" }, style]}><View style={left ? { width: left } : { flex: 1, minWidth: 0 }}>{first}</View><View style={left ? { flex: 1, minWidth: 0 } : { width: side }}>{second}</View></View> : <>{first}{second}</>;
}
function SystemPage({ children, style }: PageProps) {
  const { top, bottom, w } = useScreen(), scroll = useScroller(useIsFocused());
  return (
    <View collapsable={false} style={{ flex: 1 }}>
      <ScrollView {...scroll} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[{ width: w, alignSelf: "center", paddingHorizontal: 20, paddingTop: top + 6, paddingBottom: Math.max(bottom, 100) + 24 }, style]}>{children}</ScrollView>
      <Fade at="top" high={top + 8} />
    </View>
  );
}
function OwnPage({ children, foot, head, scroll = true, tab, style }: PageProps) {
  const { top, bottom, w } = useScreen(), focused = useIsFocused(), k = useSharedValue(tab || web ? 0 : 1), from = useSharedValue(0), [high, setHigh] = useState(136 + bottom), moving = useScroller(focused);
  useEffect(() => {
    if (!tab && !web) return;
    if (!focused) { if (tab) k.value = 0; return; }
    from.value = tab ? way.x * 46 : 40;
    k.value = 0;
    k.value = withSpring(1, { stiffness: 260, damping: 30, mass: 0.9 });
  }, [focused, from, k, tab]);
  const move = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.6), transform: [{ translateX: (1 - k.value) * from.value }] }));
  const pad = { paddingHorizontal: 20, paddingTop: head ? top + 44 : top + 6, paddingBottom: tab ? 128 + bottom : foot ? high + 14 : 28 + bottom };
  return (
    <View style={{ flex: 1 }}>
      {tab ? null : <Ground />}
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1, width: w, maxWidth: WIDEST, alignSelf: "center" }, move]}>
          {scroll ? <ScrollView {...moving} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[pad, style]}>{children}</ScrollView> : <View style={[{ flex: 1 }, pad, style]}>{children}</View>}
          <Fade at="top" high={head ? top + 60 : top + 8} />
          {head ? <View pointerEvents="box-none" style={{ position: "absolute", left: 20, right: 20, top }}>{head}</View> : null}
          {foot ? (
            <View pointerEvents="box-none" onLayout={(event) => setHigh(event.nativeEvent.layout.height)} style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 10, paddingBottom: bottom + 6 }}>
              <Fade at="bottom" high={high + 26} />
              <Panes pointerEvents="box-none" style={{ gap: 10 }}>{foot}</Panes>
            </View>
          ) : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

/** The time, refreshed often enough for "free for 30 minutes". */
export function useNow(every = 20_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), every); return () => clearInterval(timer); }, [every]);
  return now;
}

export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace("/home");
}
export function Head({ title, right, onBack }: { title: string; right?: ReactNode; onBack?: () => void }) {
  useWords();
  // In some languages a title is long: then it is smaller, on two lines.
  const { w, wide } = useScreen(), long = !wide && widthOf(tr(title)) * 19 > w - 110 - (right ? 110 : 0);
  return (
    <View style={{ height: 44, flexDirection: "row", alignItems: "center", gap: 12 }}>
      <Round icon="back" label="Back" onPress={onBack ?? goBack} />
      <T s={long ? 15.5 : wide ? 24 : 19} w={wide ? 700 : 600} style={{ flex: 1, lineHeight: long ? 21 : wide ? 32 : 26 }} numberOfLines={long ? 2 : 1} accessibilityRole="header">{title}</T>
      {right}
    </View>
  );
}

/** Things that arrive one after another, such as the rows of a list. */
export function Come({ i = 0, children, style }: { i?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withDelay(60 + i * 55, withSpring(1, { stiffness: 210, damping: 24 })); }, [i, k]);
  const move = useAnimatedStyle(() => ({ opacity: real ? 1 : Math.min(1, k.value * 1.4), transform: [{ translateY: (1 - k.value) * 22 }] }));
  return <Animated.View style={[move, style]}>{children}</Animated.View>;
}
/** Swaps its content softly when `id` changes, and lets what is below it slide to its new place. `glass` says that there is glass in it. */
export function Swap({ id, glass, children, style }: { id: string; glass?: boolean; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const fade = !(real && glass);
  return <Animated.View key={id} entering={fade ? FadeIn.duration(220) : undefined} exiting={fade && !web ? FadeOut.duration(120) : undefined} layout={LinearTransition.duration(220)} style={style}>{children}</Animated.View>;
}

/** An iPhone brings its own, which turns to glass while you hold it. */
export function Switch({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
  if (Platform.OS === "ios") return <SystemSwitch accessibilityLabel={tr(label)} value={on} onValueChange={onChange} trackColor={{ true: C.call }} />;
  return <OwnSwitch on={on} />;
}
function OwnSwitch({ on }: { on: boolean }) {
  const k = useSharedValue(on ? 1 : 0);
  useEffect(() => { k.value = withSpring(on ? 1 : 0, { stiffness: 380, damping: 24 }); }, [k, on]);
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(Math.max(0, Math.min(1, k.value)), [0, 1], ["#9A94A9", C.call]) }));
  // It stretches a little as it travels, like a drop.
  const knob = useAnimatedStyle(() => { const mid = 1 - Math.abs(k.value * 2 - 1); return { width: 26 + 8 * Math.max(0, mid), transform: [{ translateX: k.value * 20 - 4 * Math.max(0, mid) }] }; });
  return (
    <Animated.View style={[{ width: 52, height: 32, borderRadius: 16, padding: 3 }, track]}>
      <Animated.View style={[{ height: 26, borderRadius: 13, backgroundColor: "#FFFFFF", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }, knob]} />
    </Animated.View>
  );
}

/** Stands where words are about to come, as high as they will be, so that the page does not jump when they arrive. */
export function Soon({ lines = 2, high = 18 }: { lines?: number; high?: number }) {
  const k = useSharedValue(0);
  useEffect(() => { k.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true); }, [k]);
  const breathe = useAnimatedStyle(() => ({ opacity: 0.45 + 0.55 * k.value }));
  return <Animated.View accessibilityLabel={tr("Working")} style={[{ gap: 9, paddingVertical: 4 }, breathe]}>{Array.from({ length: lines }, (_, i) => <View key={i} style={{ height: high, borderRadius: high / 2, width: i === lines - 1 && lines > 1 ? "62%" : "100%", backgroundColor: ROSE }} />)}</Animated.View>;
}

/** Three dots that take turns, while something is being made. */
export function Dots({ color = C.pink }: { color?: string }) {
  const k = useSharedValue(0);
  useEffect(() => {
    let alive = true;
    const go = () => { k.value = 0; k.value = withTiming(3, { duration: 1050, easing: Easing.linear }); };
    go();
    const timer = setInterval(() => alive && go(), 1080);
    return () => { alive = false; clearInterval(timer); };
  }, [k]);
  return <View accessibilityLabel={tr("Working")} style={{ flexDirection: "row", gap: 5 }}>{[0, 1, 2].map((i) => <Dot key={i} i={i} k={k} color={color} />)}</View>;
}
function Dot({ i, k, color }: { i: number; k: { value: number }; color: string }) {
  const style = useAnimatedStyle(() => { const lift = Math.max(0, 1 - Math.abs(k.value - i - 0.5) * 1.3); return { opacity: 0.35 + 0.65 * lift, transform: [{ translateY: -4 * lift }] }; });
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, style]} />;
}

export function Problem({ children }: { children: ReactNode }) {
  return <View accessibilityRole="alert" style={{ backgroundColor: "#FFF0F1", borderRadius: 16, padding: 14, boxShadow: "0 0 0 1px #F3C3CB" }}><T c="#8F1229" w={500}>{children}</T></View>;
}
