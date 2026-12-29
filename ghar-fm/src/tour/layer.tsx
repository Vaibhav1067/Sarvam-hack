/** Runner and what it says, above every page. The page underneath stays alive: whatever is lit up can be pressed. */
import { router, usePathname } from "expo-router";
import { useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from "react-native-reanimated";
import { answers } from "../lib/ask";
import { feel } from "../lib/feel";
import { startDemo, useStore } from "../lib/store";
import type { Lang } from "../lib/languages";
import { bookOf, tr, type Words } from "../lib/words";
import { Icon } from "../ui/icons";
import { Btn, Dots, Press, T } from "../ui/kit";
import { C, Frame, GUIDE, useScreen } from "../ui/theme";
import { useReels, useRun } from "../tape/reels";
import { Tape } from "../tape/tape";
import type { Cue } from "./puppet";
import { Runner } from "./runner";
import { actOf, find, scroller, useCan, type Rect } from "./spot";
import { ANSWERED, PRODUCTS, TOURS, type Kind, type Product, type Stop } from "./stops";
import { endTour, setPath, startTour, stopNow, toStop, tour, useTour } from "./tour";
import { LINES } from "./lines";
import { hush, useVoice } from "./voice";

/** The app's texts in one language, whatever the screen shows. */
function useSay(lang: Lang) {
  const [book, setBook] = useState<{ lang: Lang; words: Words } | null>(null);
  useEffect(() => { let alive = true; void bookOf(lang).then((words) => { if (alive) setBook({ lang, words }); }); return () => { alive = false; }; }, [lang]);
  return (text: string) => (book?.lang === lang ? book.words[text] : undefined) ?? text;
}

const web = Platform.OS === "web", GAP = 20, EDGE = 14;
type Phase = "ready" | "busy" | "done";
type Ticks = Partial<Record<Product, number>>;

/** The best place for the card: beside what it talks about, never over it if there is any room. */
function place(at: Rect | null, card: { w: number; h: number }, screen: { w: number; h: number; top: number; bottom: number }, wide: boolean) {
  const { w, h } = screen;
  if (!at) return { x: (w - card.w) / 2, y: Math.max(EDGE, (h - card.h) / 2) };
  if (!wide) {
    const low = h - card.h - Math.max(10, screen.bottom);
    return { x: (w - card.w) / 2, y: at.y + at.height <= low + 8 || at.y + at.height / 2 < h * 0.46 ? low : screen.top + 2 };
  }
  const level = Math.max(EDGE, Math.min(h - card.h - EDGE, at.y + at.height / 2 - card.h / 2)), upright = Math.max(EDGE, Math.min(w - card.w - EDGE, at.x + at.width / 2 - card.w / 2));
  const all = [
    { x: at.x + at.width + GAP, y: level }, { x: at.x - GAP - card.w, y: level }, { x: upright, y: at.y + at.height + GAP }, { x: upright, y: at.y - GAP - card.h },
    { x: w - card.w - EDGE, y: h - card.h - EDGE }, { x: w - card.w - EDGE, y: EDGE },
  ];
  const fits = all.find(({ x, y }) => x >= EDGE && y >= EDGE - 1 && x + card.w <= w - EDGE + 1 && y + card.h <= h - EDGE + 1);
  const over = ({ x, y }: { x: number; y: number }) => Math.max(0, Math.min(x + card.w, at.x + at.width) - Math.max(x, at.x)) * Math.max(0, Math.min(y + card.h, at.y + at.height) - Math.max(y, at.y));
  const best = all.slice(0, 4).find((one) => one === fits);
  return best ?? all.slice(4).sort((a, b) => over(a) - over(b))[0]!;
}

export function TourLayer() {
  const on = useTour((s) => s.on), at = useTour((s) => s.at), move = useTour((s) => s.move), choosing = useTour((s) => s.choosing), joined = useStore((s) => s.me.joined), path = usePathname();
  useEffect(() => { setPath(path); }, [path]);
  const stop = on ? TOURS[on][at] ?? null : null, [ticks, setTicks] = useState<Ticks>({});
  useEffect(() => {
    answers.tell = (from, ms) => setTicks((all) => ({ ...all, ...Object.fromEntries((ANSWERED[from] ?? []).map((name) => [name, ms])) }));
    return () => { answers.tell = null; };
  }, []);
  // Whoever presses the real button instead of Runner's gets to the next stop as well.
  const was = useRef(path);
  useEffect(() => {
    if (was.current === path) return;
    was.current = path;
    const { on: now, at: here } = tour(), next = now ? TOURS[now][here + 1] : undefined;
    if (now && next && TOURS[now][here]!.path !== path && next.path === path) toStop(here + 1, { there: true });
  }, [path]);
  useEffect(() => { if (on && !joined) endTour(); }, [joined, on]);
  if (choosing) return <Choose />;
  if (!on || !stop) return null;
  return <Guide key={on} kind={on} stop={stop} at={at} move={move} of={TOURS[on].length} path={path} ticks={ticks} />;
}

function Guide({ kind, stop, at, move, of, path, ticks }: { kind: Kind; stop: Stop; at: number; move: number; of: number; path: string; ticks: Ticks }) {
  const size = useWindowDimensions(), { wide, top, bottom } = useScreen(), { guide } = useContext(Frame), here = path === stop.path, [phase, setPhase] = useState<Phase>("ready"), [menu, setMenu] = useState(false), [lost, setLost] = useState(false);
  const can = useCan(stop.act?.id), [slow, setSlow] = useState(false), lang = useStore((s) => s.me.lang);
  /** The page did its part, or tried to. It does not start by itself again. */
  const [tried, setTried] = useState(false), auto = stop.act?.auto, say = useSay(lang), words = { title: say(stop.title), say: say(stop.say), part: say(stop.part), act: stop.act && say(stop.act.label), wait: say(stop.act?.wait ?? "One moment"), next: say("Next"), skip: say("Skip"), start: say("Start") };
  // A new stop starts from the beginning.
  const [was, setWas] = useState(move);
  if (was !== move) { setWas(move); setPhase("ready"); setMenu(false); setSlow(false); setLost(false); setTried(false); }
  useEffect(() => {
    hush();
    const late = setTimeout(() => setSlow(true), 3500);
    return () => clearTimeout(late);
  }, [move]);

  // Somebody may wander off. Then Runner waits in the corner instead of pointing at nothing.
  // A page that is still on its way gets longer than one that somebody left.
  const been = useRef(-1);
  useEffect(() => {
    if (here) { been.current = move; return; }
    const late = setTimeout(() => setLost(true), phase !== "busy" && been.current === move ? 500 : 5000);
    return () => clearTimeout(late);
  }, [here, move, phase]);

  const x = useSharedValue(size.width / 2), y = useSharedValue(size.height / 2), w = useSharedValue(0), h = useSharedValue(0), cx = useSharedValue(0), cy = useSharedValue(size.height), dim = useSharedValue(0), shown = useSharedValue(0);
  const card = useRef({ w: 0, h: 0 }), [cue, setCue] = useState<Cue>(), live = useRef({ phase, size, wide, top, bottom, guide });
  useEffect(() => { live.current = { phase, size, wide, top, bottom, guide }; });
  const tall = !stop.spot;
  useEffect(() => {
    if (!here) { shown.value = withTiming(0, { duration: 160 }); dim.value = withTiming(0, { duration: 200 }); return; }
    let alive = true, seen = 0, scrolled = 0, first = true, aimed = stop.spot, last = Date.now(), checked: Phase = "ready";
    const began = Date.now(), now = { x: 0, y: 0, w: 0, h: 0, cx: 0, cy: 0 };
    const look = async () => {
      if (!alive) return;
      const { phase: doing, size: screen, wide: broad, top: over, bottom: under, guide: panel } = live.current, spot = doing === "done" && stop.after ? stop.after : stop.spot, rect = spot ? await find(spot) : null, time = Date.now(), dt = Math.min(0.1, (time - last) / 1000);
      last = time;
      // A page needs a moment to come in. If the part never appears, Runner speaks from the middle.
      if (!alive) return;
      if ((panel || card.current.h) && (rect || !stop.spot || time - began > 2600)) {
        const edge = broad ? 9 : 7, hole = rect ? { x: rect.x - edge, y: rect.y - edge, width: rect.width + edge * 2, height: rect.height + edge * 2 } : null;
        const to = place(hole, { w: card.current.w, h: card.current.h }, { w: screen.width, h: screen.height, top: over, bottom: under }, broad);
        const point = (at: Rect, name: string): Cue => { const from = panel ? [GUIDE * 0.42, 190] : [to.x + card.current.w * 0.5, to.y + 70]; return { act: "point", aim: [at.x + at.width / 2 - from[0]!, at.y + at.height / 2 - from[1]!], long: 7, key: `${move}-${name}` }; };
        const goal = { x: hole?.x ?? screen.width / 2, y: hole?.y ?? screen.height * 0.4, w: hole?.width ?? 0, h: hole?.height ?? 0, cx: to.x, cy: to.y };
        if (first) {
          first = false; seen = time;
          Object.assign(now, hole ? { x: hole.x + hole.width / 2 - hole.width * 0.6, y: hole.y + hole.height / 2 - hole.height * 0.6, w: hole.width * 1.2, h: hole.height * 1.2 } : goal, { cx: to.x, cy: to.y + 26 });
          shown.value = withSpring(1, { stiffness: 210, damping: 22 });
          setCue(hole ? point(hole, "point") : { act: stop.end ? "cheer" : "hello", key: `${move}-hello` });
        }
        // Its eye goes to something else once the button was pressed.
        if (hole && spot !== aimed) { aimed = spot; seen = time; scrolled = 0; setCue(point(hole, "after")); }
        // It glides there first, and from then on it sticks to its part while the page is scrolled.
        const quick = 1 - Math.exp(-dt * (time - seen < 700 ? 13 : 45)), calm = 1 - Math.exp(-dt * 12);
        for (const key of ["x", "y", "w", "h"] as const) now[key] += (goal[key] - now[key]) * quick;
        now.cx += (goal.cx - now.cx) * calm; now.cy += (goal.cy - now.cy) * calm;
        x.value = now.x; y.value = now.y; w.value = now.w; h.value = now.h; cx.value = now.cx; cy.value = now.cy;
        if (doing !== checked) { checked = doing; if (doing === "done") scrolled = Math.min(scrolled, 1); }
        // Brings the part into view, once when it is found and once more when there is something new in it.
        if (rect && scroller.view && time - seen > (scrolled ? 450 : 260) && scrolled < 2) {
          scrolled = scrolled === 0 ? 1 : 2;
          const space = broad ? { from: 40, to: screen.height - 24 } : { from: over + 58, to: screen.height - card.current.h - 24 }, fits = rect.height <= space.to - space.from;
          if (rect.y < space.from - 6 || rect.y + rect.height > space.to + 6) { const by = broad && fits ? rect.y + rect.height / 2 - screen.height / 2 : rect.y - space.from; if (Math.abs(by) > 8) scroller.view.scrollTo({ y: Math.max(0, scroller.y + by), animated: true }); }
        }
      }
      if (web) requestAnimationFrame(() => void look()); else setTimeout(() => void look(), 40);
    };
    void look();
    return () => { alive = false; };
  }, [cx, cy, dim, h, here, move, shown, stop, w, x, y]);
  // While something moves on the page, the rest of it gets some light back. Not while Runner still speaks about it.
  useEffect(() => { if (here) dim.value = withTiming(phase === "busy" && auto !== "now" ? 0.35 : 1, { duration: 320 }); }, [auto, dim, here, move, phase]);

  const next = useCallback(() => { feel.tap(); toStop(at + 1); }, [at]);
  const back = useCallback(() => { feel.tap(); toStop(at - 1); }, [at]);
  const close = useCallback(() => { hush(); endTour(); }, []);
  /** `alone`: nobody pressed anything, and Runner goes on with its sentence. */
  const act = useCallback(async (alone = false) => {
    const mine = tour().move, now = stopNow()?.act, run = now && actOf(now.id);
    if (!now || !run) return;
    setTried(true);
    if (!alone) { feel.tap(); hush(); }
    if (now.on && !alone) { shown.value = withTiming(0, { duration: 180 }); dim.value = withTiming(0, { duration: 220 }); }
    if (!alone) setCue({ act: "listen", key: [mine, "listen", Date.now()].join("-") });
    setPhase("busy");
    let fine = true;
    try { fine = (await run()) !== false; } catch { fine = false; }
    if (tour().move !== mine) return;
    if (now.on) { toStop(tour().at + 1, { there: true }); return; }
    // When Sarvam did not answer, the page says so, and it can be tried again.
    setPhase(fine ? "done" : "ready");
    if (fine && !alone && !stopNow()?.after) setCue({ act: "cheer", key: [mine, "done", Date.now()].join("-") });
  }, [dim, shown]);

  const wantsAct = !!stop.act && phase !== "done", offer = wantsAct && (can || (!slow && !stop.act?.soft)), voice = useVoice(here ? stop.id : null, auto === "now" || (phase === "ready" && !tried), lang === "en-IN", useCallback((secs: number) => setCue((now) => ({ ...(now?.act === "point" ? now : { act: "talk" as const }), speak: secs, long: secs || 0.01, key: `${now?.key}-${secs}` })), []));
  // The page starts by itself: at once, or when Runner has said its sentence, or when there was time to read it.
  const came = useRef(0), could = useRef(0), line = voice.has && voice.on ? LINES[stop.id]?.secs : undefined, read = line ? line + 0.9 : 1.2 + words.say.split(" ").length * 0.26;
  useEffect(() => { if (here) came.current = Date.now(); }, [here, move]);
  // What the page has just brought can be seen for a moment before it goes on.
  useEffect(() => { if (can) could.current = Date.now(); }, [can, move]);
  useEffect(() => {
    if (!auto || !here || !can || tried || phase !== "ready") return;
    const late = setTimeout(() => void act(true), Math.max(120, (auto === "now" ? came.current + 900 : Math.max(came.current + read * 1000, could.current + 2600)) - Date.now()));
    return () => clearTimeout(late);
  }, [act, auto, can, here, move, phase, read, tried]);
  useEffect(() => {
    if (!web) return;
    const key = (event: KeyboardEvent) => {
      const el = event.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      if (event.key === "Escape") { if (menu) setMenu(false); else close(); } else if (event.key === "ArrowRight") next(); else if (event.key === "ArrowLeft" && at) back(); else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [at, back, close, menu, next]);

  const holeStyle = useAnimatedStyle(() => ({ opacity: dim.value, left: x.value, top: y.value, width: w.value, height: h.value }));
  const cardStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, shown.value * 1.4), transform: [{ translateX: cx.value }, { translateY: cy.value }] }));
  const saidStyle = useAnimatedStyle(() => ({ opacity: Math.min(1, shown.value * 1.4), transform: [{ translateY: (1 - shown.value) * 14 }] }));
  const away = lost && !here, pick = (to: number) => { setMenu(false); toStop(to); }, soon = phase === "busy" || (auto === "now" && offer && !tried);
  const tools = (
    <>
      {voice.has ? <Small icon={voice.on ? "speaker" : "mute"} label={voice.on ? "Turn Runner's voice off" : "Turn Runner's voice on"} onPress={voice.toggle} /> : null}
      <Small icon="list" label="All stops" onPress={() => setMenu(!menu)} />
      <Small icon="close" label="End the tour" onPress={close} />
    </>
  );
  const chips = stop.uses ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 7, marginTop: guide ? 18 : 13 }}>{stop.uses.map((name) => <Uses key={name} name={name} ms={ticks[name]} />)}</View> : null;
  const keys = (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
      {at ? <Press quiet accessibilityLabel="Back" onPress={back}><View style={{ width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center", backgroundColor: C.mist }}><Icon name="back" size={20} /></View></Press> : null}
      {soon ? <View style={{ flex: 1, minHeight: 46, flexDirection: "row", alignItems: "center", gap: 11 }}><Dots /><T raw w={500} c={C.grey} style={{ flex: 1, lineHeight: 20 }}>{words.wait}</T></View>
        : offer ? <Go label={words.act!} icon={stop.act!.icon} disabled={!can} onPress={() => void act()} />
          : <Go label={at ? words.next : words.start} onPress={next} />}
      {offer || soon ? <Press quiet accessibilityLabel="Skip" onPress={next}><View style={{ height: 46, paddingHorizontal: 12, justifyContent: "center" }}><T raw w={600} c={C.grey}>{words.skip}</T></View></Press> : null}
    </View>
  );
  const step = `${words.part}, ${at + 1} / ${of}`;
  // Around the hole everything gets darker. Without one there is nothing to look at but Runner.
  const light = web ? <Animated.View pointerEvents="none" style={[{ position: "absolute", borderRadius: tall ? 0 : 26, boxShadow: `${tall ? "" : "0 0 0 3px #FFFFFF, 0 0 0 6px #F0437F, "}0 0 0 4000px rgba(43,10,27,${guide ? 0.46 : 0.56})` }, holeStyle]} /> : <Shade whole={tall} far={Math.max(size.width, size.height) + 80} dim={dim} x={x} y={y} w={w} h={h} />;

  if (guide) return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 80, overflow: "hidden" }]}>
      {tall && !stop.end ? null : light}
      {stop.end && here && kind === "judges" ? <View pointerEvents="none" style={{ position: "absolute", left: GUIDE, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center", padding: 30 }}><Animated.View style={[{ width: "100%", maxWidth: 720, backgroundColor: "#FFFFFF", borderRadius: 30, paddingHorizontal: 30, paddingVertical: 24 }, saidStyle]}><Products ticks={ticks} wide high={(size.height - 190) / 6} /></Animated.View></View> : null}
      <View accessibilityLabel={tr("The tour")} style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: GUIDE, backgroundColor: "#FFFFFF", paddingHorizontal: 30, paddingTop: 22, paddingBottom: 24, boxShadow: "0 0 40px rgba(43,10,27,0.20)" }}>
        <View style={{ flexDirection: "row", alignItems: "center", marginRight: -12 }}><Brand /><View style={{ flex: 1 }} />{tools}</View>
        {menu ? <View style={{ flex: 1, marginTop: 14 }}><Menu at={at} onPick={pick} high={size.height - 190} /></View> : (
          <>
            <View pointerEvents="none" style={{ height: Math.max(150, Math.min(230, size.height * 0.27)), justifyContent: "flex-end", paddingLeft: 34, paddingBottom: 4 }}><Runner size={Math.max(116, Math.min(168, size.height * 0.19))} cue={cue} /></View>
            <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
              {away ? <><T s={26} w={700}>Look around as long as you like</T><T s={17} style={{ marginTop: 8, lineHeight: 26 }}>I'll wait here.</T></> : (
                <Animated.View accessibilityLiveRegion="polite" style={saidStyle}>
                  <T raw s={26} w={700} style={{ marginTop: 14, lineHeight: 31 }} accessibilityRole="header">{words.title}</T>
                  <T raw s={17} style={{ marginTop: 9, lineHeight: 26 }}>{words.say}</T>
                  {chips}
                </Animated.View>
              )}
            </ScrollView>
          </>
        )}
        <View style={{ paddingTop: 14 }}>
          {away ? <Go label={tr("Go on with the tour")} onPress={() => toStop(at)} /> : stop.end ? <After onClose={close} /> : keys}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14, marginTop: 18 }}><View style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: C.blush, overflow: "hidden" }}><View style={{ height: 5, borderRadius: 3, width: `${((at + 1) / of) * 100}%`, backgroundColor: C.pink }} /></View><T raw s={14} c={C.grey}>{step}</T></View>
        </View>
      </View>
    </View>
  );
  const broad = stop.end && wide ? 760 : wide ? 384 : Math.min(size.width - 20, 440), stand = tall ? (wide ? 150 : stop.end && kind === "judges" ? 84 : 118) : wide ? 104 : 72;
  if (away) return <Waiting onGo={() => toStop(at)} onClose={close} />;
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 80, overflow: "hidden" }]}>
      {light}
      <Animated.View pointerEvents={here ? "box-none" : "none"} onLayout={(event) => { card.current = { w: event.nativeEvent.layout.width, h: event.nativeEvent.layout.height }; }} style={[{ position: "absolute", left: 0, top: 0, width: broad }, cardStyle]}>
        <View pointerEvents="none" style={{ alignItems: "center", marginBottom: -stand * 0.045, zIndex: 2 }}><Runner size={stand} cue={cue} /></View>
        <View accessibilityLiveRegion="polite" accessibilityLabel={tr("The tour")} style={{ backgroundColor: "#FFFFFF", borderRadius: 28, overflow: "hidden", boxShadow: "0 18px 50px rgba(43,10,27,0.34)" }}>
          <View style={{ height: 5, backgroundColor: C.blush }}><View style={{ height: 5, width: `${((at + 1) / of) * 100}%`, backgroundColor: C.pink, borderTopRightRadius: 3, borderBottomRightRadius: 3 }} /></View>
          <View style={{ paddingHorizontal: wide ? 22 : 18, paddingTop: 10, paddingBottom: wide ? 20 : 14 }}>
            <View style={{ flexDirection: "row", alignItems: "center", marginRight: -10 }}><T raw s={14} c={C.grey} style={{ flex: 1 }}>{step}</T>{tools}</View>
            {menu ? <Menu at={at} onPick={pick} high={Math.min(380, size.height * 0.5)} /> : stop.end ? (
              <ScrollView style={{ maxHeight: size.height - stand - 90 }} showsVerticalScrollIndicator={false}>
                <T raw s={wide ? 26 : 22} w={700} accessibilityRole="header">{words.title}</T>
                <T raw s={16.5} style={{ marginTop: 5, marginBottom: 14, lineHeight: 24 }}>{words.say}</T>
                {kind === "judges" ? <Products ticks={ticks} wide={wide} high={wide ? 40 : 33} /> : null}
                <View style={{ marginTop: 18 }}><After onClose={close} /></View>
              </ScrollView>
            ) : (
              <>
                <T raw s={wide ? 22 : 20} w={700} style={{ marginTop: 2, lineHeight: wide ? 28 : 26 }} accessibilityRole="header">{words.title}</T>
                {phase === "busy" && !auto ? null : <><T raw s={wide ? 16 : 15.5} style={{ marginTop: 6, lineHeight: wide ? 24 : 22 }}>{words.say}</T>{chips}</>}
                <View style={{ marginTop: phase === "busy" && !auto ? 6 : 16 }}>{keys}</View>
              </>
            )}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

function Brand() {
  const reels = useReels(0.2);
  useRun(reels);
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Tape width={46} label={{ lines: ["", ""], show: "", date: "" }} reels={reels} /><T s={20} w={700}>Ghar FM</T></View>;
}
const Small = ({ icon, label, onPress }: { icon: "list" | "close" | "speaker" | "mute"; label: string; onPress: () => void }) => (
  <Press quiet accessibilityLabel={label} onPress={onPress}><View style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}><Icon name={icon} size={19} color={C.grey} /></View></Press>
);
/** The one button that always leads on. */
function Go({ label, icon, disabled, onPress }: { label: string; icon?: React.ComponentProps<typeof Icon>["name"]; disabled?: boolean; onPress: () => void }) {
  return (
    <Press quiet disabled={disabled} accessibilityLabel={label} onPress={onPress} style={{ flex: 1 }}>
      <View style={{ minHeight: 46, borderRadius: 23, backgroundColor: C.deep, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16 }}>{icon ? <Icon name={icon} size={18} color="#FFFFFF" /> : null}<T raw s={16} w={600} c="#FFFFFF" style={{ flexShrink: 1, textAlign: "center" }}>{label}</T></View>
    </Press>
  );
}
/** A product of Sarvam, and how long it took to answer once it has. */
function Uses({ name, ms }: { name: Product; ms?: number }) {
  const live = ms !== undefined;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, height: 30, borderRadius: 15, paddingHorizontal: 12, backgroundColor: live ? "#E2F4EA" : "#FFF1CC" }}>
      {live ? <Icon name="check" size={14} color={C.call} /> : null}<T raw s={14} w={600} c={live ? "#0B5F36" : "#6B4700"}>{PRODUCTS[name].name}{live ? `, ${(ms / 1000).toFixed(1)} s` : ""}</T>
    </View>
  );
}

function Menu({ at, onPick, high }: { at: number; onPick: (at: number) => void; high: number }) {
  const on = tour().on!, stops = TOURS[on];
  return (
    <ScrollView style={{ maxHeight: high, marginTop: 4 }}>
      {stops.map((stop, i) => (
        <View key={stop.id}>
          {stop.part !== stops[i - 1]?.part ? <T s={14} c={C.grey} style={{ marginTop: i ? 10 : 0, marginBottom: 2 }}>{stop.part}</T> : null}
          <Pressable accessibilityRole="button" onPress={() => { feel.tap(); onPick(i); }} style={({ hovered }: { hovered?: boolean }) => ({ minHeight: 40, marginHorizontal: -10, paddingHorizontal: 10, borderRadius: 12, justifyContent: "center", backgroundColor: i === at ? C.blush : hovered ? C.mist : "transparent" })}><T w={i === at ? 600 : 500}>{stop.title}</T></Pressable>
        </View>
      ))}
    </ScrollView>
  );
}

/** Everything of Sarvam that was at work, with how long each took to answer. */
function Products({ ticks, wide, high }: { ticks: Ticks; wide: boolean; high: number }) {
  return (
    <>
      <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 30 }}>
        {(Object.keys(PRODUCTS) as Product[]).map((name) => {
          const ms = ticks[name];
          return (
            <View key={name} style={{ width: wide ? "46%" : "100%", flexGrow: 1, minHeight: Math.max(33, Math.min(66, high)), flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderColor: C.line }}>
              <View style={{ flex: 1, flexDirection: wide ? "column" : "row", gap: wide ? 0 : 10 }}><T raw w={600} s={wide ? 16.5 : 15} style={wide ? null : { width: 112, flexShrink: 0 }}>{PRODUCTS[name].name}</T><T c={C.grey} s={wide ? 14.5 : 14} style={{ flex: wide ? undefined : 1, lineHeight: 18 }}>{PRODUCTS[name].does}</T></View>
              {ms !== undefined ? <T raw s={14.5} w={600} c={C.call} style={{ fontVariant: ["tabular-nums"] }}>{(ms / 1000).toFixed(1)} s</T> : null}
            </View>
          );
        })}
      </View>
      {Object.keys(ticks).length ? <T s={14} c={C.grey} style={{ marginTop: 12 }}>The green times are how long Sarvam took to answer you, just now.</T> : null}
      <T s={14} c={C.grey} style={{ marginTop: Object.keys(ticks).length ? 2 : 12 }}>Bulbul speaks for this sample family. In yours, everyone keeps their own voice.</T>
    </>
  );
}
function After({ onClose }: { onClose: () => void }) {
  const demo = useStore((s) => s.me.demo), judges = tour().on === "judges", { wide } = useScreen(), row = !wide && (judges || !demo);
  return (
    <View style={{ gap: 10 }}>
      {demo ? <Btn small tone="call" label="Start my own family" onPress={() => { onClose(); router.push("/join"); }} /> : null}
      <View style={{ flexDirection: row ? "row" : "column", gap: 10 }}>
        <Btn small tone="dark" label="Explore on my own" style={row ? { flex: 1.6 } : undefined} onPress={onClose} />
        <Btn small tone="pink" label={judges || !demo ? "Once more" : "Show me everything"} style={row ? { flex: 1 } : undefined} onPress={() => startTour(judges || demo ? "judges" : "quick")} />
      </View>
    </View>
  );
}

type Hole = { x: SharedValue<number>; y: SharedValue<number>; w: SharedValue<number>; h: SharedValue<number> };
/** A frame that stands `by` outside the hole. */
function Ring({ by, thick, color, x, y, w, h }: Hole & { by: number; thick: number; color: string }) {
  const at = useAnimatedStyle(() => ({ left: x.value - by, top: y.value - by, width: w.value + by * 2, height: h.value + by * 2 }));
  return <Animated.View style={[{ position: "absolute", borderWidth: thick, borderRadius: 26 + by, borderColor: color }, at]} />;
}
/** The same dark with a hole on a phone. A shadow that large is too much for it to draw, a very thick border is not. */
function Shade({ whole, far, dim, ...hole }: Hole & { whole: boolean; far: number; dim: SharedValue<number> }) {
  const all = useAnimatedStyle(() => ({ opacity: dim.value }));
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: "hidden" }, whole ? { backgroundColor: DARK } : null, all]}>
      {whole ? null : <><Ring {...hole} by={far} thick={far} color={DARK} /><Ring {...hole} by={6} thick={3} color="#F0437F" /><Ring {...hole} by={3} thick={3} color="#FFFFFF" /></>}
    </Animated.View>
  );
}
const DARK = "rgba(43,10,27,0.56)";

/** Runner in the corner, for as long as somebody looks around on their own. */
function Waiting({ onGo, onClose }: { onGo: () => void; onClose: () => void }) {
  const { wide, bottom } = useScreen();
  return (
    <View style={{ position: "absolute", right: wide ? 22 : 12, bottom: wide ? 20 : bottom + 92, zIndex: 80, flexDirection: "row", alignItems: "center", backgroundColor: "#FFFFFF", borderRadius: 30, paddingLeft: 12, paddingRight: 4, height: 60, boxShadow: "0 10px 30px rgba(43,10,27,0.28)" }}>
      <Runner size={46} /><Press accessibilityLabel="Go on with the tour" onPress={onGo}><View style={{ height: 60, justifyContent: "center", paddingLeft: 30, paddingRight: 8 }}><T w={600}>Go on with the tour</T></View></Press><Small icon="close" label="End the tour" onPress={onClose} />
    </View>
  );
}

function Choose() {
  const { wide } = useScreen(), size = useWindowDimensions(), k = useSharedValue(0);
  useEffect(() => { k.value = withSpring(1, { stiffness: 210, damping: 22 }); }, [k]);
  const come = useAnimatedStyle(() => ({ opacity: Math.min(1, k.value * 1.5), transform: [{ translateY: (1 - k.value) * 24 }] }));
  const pick = (kind: "judges" | "quick") => { if (!tour().on) startDemo(); startTour(kind); };
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 80, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(43,10,27,0.56)" }]}>
      <Pressable accessibilityLabel={tr("Close")} style={StyleSheet.absoluteFill} onPress={endTour} />
      <Animated.View style={[{ width: Math.min(size.width - 24, wide ? 620 : 420) }, come]}>
        <View pointerEvents="none" style={{ alignItems: "center", marginBottom: -6, zIndex: 2 }}><Runner size={wide ? 140 : 112} cue={{ act: "hello", key: "choose" }} /></View>
        <View style={{ backgroundColor: "#FFFFFF", borderRadius: 28, padding: wide ? 26 : 18, gap: 14 }}>
          <T s={24} w={700} style={{ textAlign: "center" }}>Which tour would you like?</T>
          <View style={{ flexDirection: wide ? "row" : "column", gap: 12 }}>
            <Way title="Everything, for judges" about="Under two minutes. All 11 Sarvam products, live." strong onPress={() => pick("judges")} />
            <Way title="Just how it works" about="Under a minute. Listen, flip, record, call." onPress={() => pick("quick")} />
          </View>
        </View>
      </Animated.View>
    </View>
  );
}
function Way({ title, about, strong, onPress }: { title: string; about: ReactNode; strong?: boolean; onPress: () => void }) {
  return (
    <Press accessibilityLabel={title} onPress={onPress} style={{ flex: 1 }}>
      <View style={{ minHeight: 118, borderRadius: 22, padding: 18, gap: 5, backgroundColor: strong ? C.deep : C.blush }}><T s={18.5} w={700} c={strong ? "#FFFFFF" : C.ink}>{title}</T><T s={15} c={strong ? "#FFFFFF" : "#5E3F50"} style={{ lineHeight: 21 }}>{about}</T></View>
    </Press>
  );
}
