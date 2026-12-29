import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BackHandler, Platform, View } from "react-native";
import Animated, { Easing, FadeIn, useAnimatedStyle } from "react-native-reanimated";
import { clock, piecesOf, SAMPLE_SHOW, type Side, type Voiced } from "../lib/family";
import { feel } from "../lib/feel";
import { languageName, LANGS } from "../lib/languages";
import { useTape } from "../lib/player";
import { useStore, voicedFor } from "../lib/store";
import { Deck } from "../tape/deck";
import { labelOf, playerReady, stopFlight } from "../tape/flight";
import type { KeyDef } from "../tape/key";
import { FLIP, LOAD, M, playerAt, REST, run, wordsAt } from "../tape/motion";
import { useReels, useRun } from "../tape/reels";
import { HEAD, useStand } from "../tape/stand";
import { Strip } from "../tape/strip";
import { AskCard, callFrom } from "../ui/askcard";
import { Face } from "../ui/face";
import { LOOK } from "../ui/glass";
import { Icon } from "../ui/icons";
import { Btn, Dots, goBack, Ground, Head, Problem, Swap, T } from "../ui/kit";
import { C } from "../ui/theme";
import { Wave } from "../ui/wave";
import { Spot, useAct } from "../tour/spot";
import { useOwnWords } from "../lib/own";
import { tr } from "../lib/words";

export default function Listen() {
  const { show: id, fly } = useLocalSearchParams<{ show?: string; fly?: string }>();
  const shows = useStore((s) => s.shows), me = useStore((s) => s.me), { u, w, top, bottom, deck, skin, wide, full, h } = useStand();
  const show = shows.find((one) => one.id === id) ?? SAMPLE_SHOW, lang = me.lang;
  const [voiced, setVoiced] = useState<Voiced | null>(show.voiced[lang] ?? null), [problem, setProblem] = useState<string | null>(null);
  const [side, setSide] = useState<Side>("A"), [ended, setEnded] = useState(false), [landed, setLanded] = useState(!fly);
  useOwnWords(show.sample ? [] : [show.title, show.call.reason, show.call.question]);
  // Until the show is ready in this language, the player shows it in the one it was made in.
  const using = voiced ?? Object.values(show.voiced)[0]!;
  const pieces = useMemo(() => piecesOf(show, using, lang, side), [show, using, lang, side]);
  const reels = useReels(0), winding = useRef(false), flipping = useRef(false);
  useRun(reels);
  const tape = useTape(`${show.id}-${voiced ? lang : "first"}`, pieces, 0, useCallback(() => { feel.key(); setEnded(true); }, []));

  const [tries, setTries] = useState(0);
  useEffect(() => {
    if (voiced) return;
    let alive = true;
    voicedFor(show, lang).then((got) => { if (alive) setVoiced(got); }, (error: Error) => { if (alive) setProblem(error.message); });
    return () => { alive = false; };
  }, [lang, show, tries, voiced]);

  /** Starts by itself once the tape is in and the show is there. */
  const started = useRef(false);
  useEffect(() => {
    if (!fly) { stopFlight(); return; }
    let alive = true;
    void playerReady().then(() => { if (alive) setLanded(true); });
    return () => { alive = false; stopFlight(); };
  }, [fly]);
  // The tape that turns over is only made now, so that it never holds up the tape on its way in.
  const [flips, setFlips] = useState<Side>();
  useEffect(() => { if (!landed) return; const soon = setTimeout(() => setFlips("A"), 500); return () => clearTimeout(soon); }, [landed]);
  const { play } = tape;
  useEffect(() => { if (fly && landed && voiced && !started.current) { started.current = true; play(0); } }, [fly, landed, voiced, play]);

  // The reels follow the sound.
  useEffect(() => {
    if (winding.current) return;
    reels.speed.value = tape.playing ? 1 : 0;
    reels.aim.value = tape.total ? tape.pos / tape.total : 0;
  }, [reels, tape.playing, tape.pos, tape.total]);

  /** Fast winding: the reels race, then the sound goes on from there. */
  const wind = useCallback((to: number) => {
    const on = tape.playing || winding.current || ended, from = tape.pos;
    setEnded(false);
    feel.tap();
    winding.current = true;
    tape.pause();
    reels.speed.value = (to >= from ? 1 : -1) * Math.min(22, 7 + Math.abs(to - from) * 1.2);
    reels.aim.value = to / tape.total;
    setTimeout(() => { winding.current = false; reels.speed.value = 0; tape.seek(to, on); }, 420);
  }, [ended, reels, tape]);

  const flip = async (aloud = false) => {
    if (flipping.current || !landed || !flips) return;
    flipping.current = true;
    const on = tape.playing, index = tape.index;
    tape.pause();
    feel.key();
    await run(M.door, 1, 240, Easing.out(Easing.quad));
    M.k.value = 0;
    M.phase.value = FLIP;
    await run(M.k, 1, 1350);
    if (!flipping.current) return;
    const next: Side = side === "A" ? "B" : "A";
    setSide(next);
    // The still tape needs a moment to show its other side before the moving one goes.
    await new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done())));
    M.phase.value = REST;
    // Only now that it is out of sight does it get ready for the next turn. Any sooner and side A would show again.
    setFlips(next);
    await run(M.door, 0, 240, Easing.bezierFn(0.5, 0, 0.8, 0.6));
    if (!flipping.current) return;
    feel.door();
    flipping.current = false;
    const at = piecesOf(show, using, lang, next)[index]?.at ?? 0;
    tape.seek(ended ? 0 : at, on || aloud);
    if (aloud) setEnded(false);
  };
  const leave = useCallback(() => { flipping.current = false; stopFlight(); goBack(); }, []);
  useEffect(() => { const back = BackHandler.addEventListener("hardwareBackPress", () => { leave(); return true; }); return () => back.remove(); }, [leave]);

  const { index, piece } = tape, ready = landed && !!voiced;
  const toBack = () => wind(ended ? pieces[pieces.length - 2]!.at : tape.pos - piece.at > 2.5 ? piece.at : pieces[Math.max(0, index - 1)]!.at);
  const toNext = () => { const next = pieces[index + 1]; if (next) wind(next.at + 0.01); };
  const toggle = () => { if (ended) { setEnded(false); wind(0); } else if (tape.playing) tape.pause(); else tape.play(); };
  useAct("resume", ready && !tape.playing ? toggle : null);
  useAct("flip", ready && flips ? () => flip(true) : null);
  const live = useRef({ toBack, toNext, toggle });
  useEffect(() => { live.current = { toBack, toNext, toggle }; });
  const keys = useMemo<KeyDef[]>(() => [
    { id: "back", icon: "rew", label: "Back", off: !ready, onPress: () => live.current.toBack() },
    { id: "play", icon: tape.playing ? "pause" : "play", label: tape.playing ? "Pause" : ended ? "Again" : "Play", off: !ready, onPress: () => live.current.toggle() },
    { id: "next", icon: "ff", label: "Next", off: !ready || ended, onPress: () => live.current.toNext() },
    { id: "call", icon: "call", label: "Call", tone: "call", lit: ended, onPress: () => { stopFlight(); callFrom(show); } },
  ], [ended, ready, show, tape.playing]);
  const title = tr(show.title), label = useMemo(() => labelOf({ no: show.no, date: show.date, title }), [show.no, show.date, title]);
  const rising = useAnimatedStyle(() => {
    // They come up with the player, so that they never show through it.
    const on = M.phase.value === LOAD;
    return { opacity: on ? wordsAt(M.load.value) : 1, transform: [{ translateY: on ? playerAt(M.load.value, M.far.value, u) : 0 }] };
  });
  const count = tape.pos;
  const head = <Head title={side === "A" ? "Side A, their voices" : `Side B, in ${LANGS[lang].name}`} onBack={leave} right={<Btn small tone="light" icon="flip" label="Flip" accessibilityLabel="Flip the tape" disabled={!ready} onPress={() => void flip()} />} />;
  const player = <Spot id="deck"><Deck skin={skin} flips={flips} u={u} label={label} side={side} reels={reels} keys={keys} strip={<Strip skin={skin} on={tape.playing} count={count} no={show.no} title={show.title} u={u} />} /></Spot>;
  const below = ended ? <Animated.View entering={LOOK === "native" ? undefined : FadeIn.duration(350)}><AskCard show={show} me={me.name} />{Platform.OS === "web" ? <Btn tone="light" icon="send" label="Send it on WhatsApp" style={{ marginTop: 12 }} onPress={() => { stopFlight(); router.push({ pathname: "/send", params: { show: show.id } }); }} /> : null}</Animated.View>
    : problem ? <View style={{ gap: 12 }}><Problem>{problem}</Problem><Btn label="Try again" onPress={() => { setProblem(null); setTries(tries + 1); }} /></View>
      : !voiced ? <View style={{ gap: 14 }}><T s={21} w={600}>Putting your show in {LANGS[lang].name}</T><T c={C.grey}>Sarvam is translating the host and everyone's words. It takes a few seconds, once.</T><Dots /></View>
        : (
          <>
            {/* The wave belongs to the player and stays where it is. Only the words under it change, and what is free lies below them. */}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <T s={14} w={500} style={{ width: 32, fontVariant: ["tabular-nums"] }}>{clock(tape.pos)}</T>
              <Wave pieces={pieces} total={tape.total} pos={tape.pos} onSeek={(at) => { if (ready) wind(at); }} />
              <T s={14} w={500} style={{ width: 32, textAlign: "right", fontVariant: ["tabular-nums"] }}>{clock(tape.total)}</T>
            </View>
            <View style={{ marginTop: 16, minHeight: wide ? 236 : undefined }}><Swap id={piece.key}><Said piece={piece} into={tape.pos - piece.at} side={side} order={show.items.findIndex((item) => item.id === piece.who?.id) + 1} of={show.items.length} wide={wide} tall={h >= 800} /></Swap></View>
          </>
        );
  // On a computer the words stand beside the player, in the middle of its height.
  if (wide) return (
    <View style={{ flex: 1 }}>
      <Ground />
      <View style={{ width: full, alignSelf: "center", paddingTop: top }}>
        <View style={{ height: HEAD, zIndex: 3 }}>{head}</View>
        <View style={{ flexDirection: "row", gap: 34, height: h - top - HEAD }}>
          <View style={{ width: w - 40, marginTop: deck - top - HEAD, zIndex: 2 }}>{player}</View>
          <Animated.View style={[{ flex: 1, marginTop: deck - top - HEAD, height: 372 * u, justifyContent: "center" }, rising]}><Spot id="words">{below}</Spot></Animated.View>
        </View>
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <Ground />
      <View style={{ flex: 1, width: w, alignSelf: "center", paddingTop: top, paddingHorizontal: 20 }}>
        <View style={{ height: HEAD }}>{head}</View>
        <View style={{ marginTop: deck - top - HEAD, alignItems: "center", zIndex: 2 }}>{player}</View>
        <Animated.View style={[{ flex: 1, paddingTop: 18 * u, paddingBottom: bottom + 4 }, rising]}><Spot id="words" style={{ flex: 1 }}>{below}</Spot></Animated.View>
      </View>
    </View>
  );
}

/** Who speaks, and their words as they are said. */
function Said({ piece, into, side, order, of, wide, tall }: { wide?: boolean; /** There is room for larger words. */ tall?: boolean; piece: ReturnType<typeof useTape>["piece"]; into: number; side: Side; order: number; of: number }) {
  const { who } = piece, words = piece.text.split(" "), said = into <= 0 ? 0 : Math.ceil((into / piece.secs) * words.length * 1.1), long = piece.text.length > 150, few = piece.text.length + (piece.sub?.length ?? 0) < 170, size = wide ? (long ? 21 : 28) : long ? 17 : tall && few ? 24 : 21, line = Math.round(size * (long ? 1.41 : 1.43));
  return (
    <View>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
        {who ? <Face id={who.face} size={46} /> : <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: C.pink, alignItems: "center", justifyContent: "center" }}><Icon name="mic" size={22} color="#FFFFFF" /></View>}
        <View style={{ flex: 1 }}>
          <T s={17} w={600}>{who ? (who.letter ? `A letter from ${who.letter}` : who.me ? "You" : who.name) : "Your host"}</T>
          <T c={C.grey}>{!who ? "Ghar FM" : side === "A" || piece.spoken === who.spoken ? who.letter ? `Read aloud in ${languageName(who.spoken)}` : who.sample ? `Speaking ${languageName(who.spoken)}, a sample voice` : `Speaking ${languageName(who.spoken)}` : `The same words, in ${languageName(piece.spoken ?? null)}`}</T>
        </View>
        {who ? <T c={C.grey}>{order} of {of}</T> : null}
      </View>
      <T s={size} w={600} raw c="#827C91" numberOfLines={5} style={{ marginTop: wide ? 16 : 12, lineHeight: line }}><T raw s={size} w={600} style={{ lineHeight: line }}>{words.slice(0, said).join(" ")}</T>{said ? " " : ""}{words.slice(said).join(" ")}</T>
      {piece.sub ? <T raw s={wide ? 17.5 : 16} c={C.grey} numberOfLines={3} style={{ marginTop: 8 }}>{piece.sub}</T> : null}
    </View>
  );
}
