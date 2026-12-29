/** The same in a browser: a small picture of yourself, and a recording light enough to send. */
import { useIsFocused } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { toBase64 } from "../lib/bytes";
import { clock } from "../lib/family";
import { tr } from "../lib/words";
import type { FilmProps, ScreenProps } from "./film";
import { Icon, type IconName } from "./icons";
import { Btn, Dots, Press, T } from "./kit";
import { C } from "./theme";

export const LONGEST_WISH = 15;
const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp8,opus", "video/webm"];
/** How high a video stands. Its own shape says how wide it is, so there is never a black bar beside it. */
const HIGH = 420;
const FRAME = { objectFit: "cover", borderRadius: 20, backgroundColor: C.blush, display: "block", margin: "0 auto" } as const;
const shaped = (ratio: number) => ({ ...FRAME, width: `min(100%, ${Math.round(HIGH * ratio)}px)`, aspectRatio: ratio });

export function Filmer({ onFilm, onProblem }: FilmProps) {
  const box = useRef<HTMLVideoElement | null>(null), stream = useRef<MediaStream | null>(null), recorder = useRef<MediaRecorder | null>(null);
  const [state, setState] = useState<"off" | "ready" | "on">("off"), [left, setLeft] = useState(LONGEST_WISH);
  const close = useCallback(() => { stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null; }, []);
  useEffect(() => close, [close]);
  useEffect(() => { if (state !== "off" && box.current && stream.current) box.current.srcObject = stream.current; }, [state]);
  useEffect(() => {
    if (state !== "on") return;
    const from = Date.now(), timer = setInterval(() => {
      const rest = LONGEST_WISH - (Date.now() - from) / 1000;
      setLeft(Math.max(0, Math.ceil(rest)));
      if (rest <= 0.4) recorder.current?.stop();
    }, 100);
    return () => clearInterval(timer);
  }, [state]);

  const look = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true, video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 640 }, frameRate: { ideal: 24 } } });
      setState("ready");
    } catch { onProblem("Ghar FM can't use the camera. Allow the camera and the microphone, then try again."); }
  };
  const film = () => {
    const mimeType = TYPES.find((type) => MediaRecorder.isTypeSupported(type)), parts: Blob[] = [];
    const one = new MediaRecorder(stream.current!, { mimeType, videoBitsPerSecond: 900_000, audioBitsPerSecond: 64_000 });
    one.ondataavailable = (event) => parts.push(event.data);
    one.onstop = () => {
      close();
      setState("off");
      void new Blob(parts).arrayBuffer().then((film) => onFilm(toBase64(new Uint8Array(film))));
    };
    recorder.current = one;
    one.start();
    setLeft(LONGEST_WISH);
    setState("on");
  };
  return (
    <View style={{ gap: 12 }}>
      {state === "off" ? null : <video ref={box} autoPlay muted playsInline aria-label="What your camera sees" style={{ ...shaped(3 / 4), transform: "scaleX(-1)" }} />}
      {state === "on" ? <T s={18} w={600} style={{ textAlign: "center" }}>{left} seconds left</T> : null}
      {state === "off" ? <Btn icon="video" label="Open the camera" onPress={() => void look()} /> : state === "ready" ? <Btn tone="red" icon="dot" label="Record your wish" onPress={film} /> : <Btn icon="stop" label="Stop" onPress={() => recorder.current?.stop()} />}
    </View>
  );
}

/** An iPhone fills its screen only with its own player, and says so with another name. */
type Film = HTMLVideoElement & { webkitEnterFullscreen?: () => void };
const CAN_FILL = typeof document !== "undefined" && (document.fullscreenEnabled || "webkitEnterFullscreen" in HTMLVideoElement.prototype);
/** The buttons go away this long after the mouse has come to rest. */
const REST = 2200;

/** A video with our own buttons. They wait as one round button, which opens into a bar. The picture itself can be pressed as well. */
export function Screen({ uri, play, onEnd }: ScreenProps) {
  // Nearly all are filmed upright. Until the video says its shape, that one keeps its place.
  const [ratio, setRatio] = useState(3 / 4), focused = useIsFocused();
  const [state, setState] = useState<"new" | "on" | "paused" | "done" | "broken">("new"), [slow, setSlow] = useState(false), [awake, setAwake] = useState(true), [full, setFull] = useState(false);
  const [at, setAt] = useState(0), [long, setLong] = useState(0), [mute, setMute] = useState(false);
  const box = useRef<HTMLDivElement | null>(null), film = useRef<Film | null>(null), line = useRef<HTMLDivElement | null>(null), slider = useRef<HTMLInputElement | null>(null), rest = useRef<ReturnType<typeof setTimeout>>(undefined), finger = useRef(false);

  const wake = useCallback(() => { setAwake(true); clearTimeout(rest.current); rest.current = setTimeout(() => setAwake(false), REST); }, []);
  /** Moves the line without drawing everything again, so that it glides. */
  const draw = useCallback(() => {
    const { currentTime = 0, duration = 0 } = film.current ?? {};
    line.current?.style.setProperty("--at", String(duration ? Math.min(1, currentTime / duration) : 0));
    if (slider.current) slider.current.value = String(currentTime);
    setAt(Math.floor(currentTime));
  }, []);
  useEffect(() => {
    if (state !== "on") return;
    let next = 0;
    const step = () => { draw(); next = requestAnimationFrame(step); };
    step();
    return () => cancelAnimationFrame(next);
  }, [draw, state]);
  useEffect(() => () => clearTimeout(rest.current), []);
  // It does not go on talking behind another page.
  useEffect(() => { if (!focused) film.current?.pause(); }, [focused]);
  useEffect(() => {
    const change = () => setFull(!!box.current && document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", change);
    return () => document.removeEventListener("fullscreenchange", change);
  }, []);

  const toggle = () => { const it = film.current; if (!it) return; if (it.paused || it.ended) void it.play().catch(() => {}); else it.pause(); };
  const go = (to: number) => { if (!film.current) return; film.current.currentTime = Math.max(0, Math.min(long, to)); draw(); wake(); };
  const fill = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (box.current?.requestFullscreen) void box.current.requestFullscreen().catch(() => {});
    else film.current?.webkitEnterFullscreen?.();
  };
  const open = state !== "new", seen = state !== "on" || awake;
  return (
    <div
      ref={box} onPointerMove={(event) => { if (event.pointerType === "mouse") wake(); }} onKeyDown={wake} onFocus={wake}
      style={{ ...shaped(ratio), position: "relative", overflow: "hidden", cursor: seen ? undefined : "none", ...(full ? { width: "100%", height: "100%", aspectRatio: "auto", borderRadius: 0, backgroundColor: "#000000" } : null) }}
    >
      <video
        ref={film} src={`${uri}#t=0.001`} playsInline preload="metadata" autoPlay={play} muted={mute} aria-label={tr("Your wish in their language")}
        style={{ width: "100%", height: "100%", display: "block", objectFit: full ? "contain" : "cover", cursor: seen ? "pointer" : "none" }}
        onPointerDown={(event) => { finger.current = event.pointerType !== "mouse"; }}
        // A finger has no way to ask for the buttons, so its first touch brings them back and its second one stops the video.
        onClick={() => { if (state === "broken") return; if (finger.current && state === "on" && !awake) wake(); else toggle(); }}
        onLoadedMetadata={({ currentTarget: { videoWidth, videoHeight, duration } }) => { if (videoWidth && videoHeight) setRatio(videoWidth / videoHeight); if (Number.isFinite(duration)) setLong(duration); }}
        onDurationChange={({ currentTarget: { duration } }) => { if (Number.isFinite(duration)) setLong(duration); }}
        onPlay={() => { setState("on"); wake(); }} onPause={({ currentTarget }) => { if (!currentTarget.ended) setState("paused"); }} onEnded={() => { draw(); setState("done"); onEnd?.(); }}
        onSeeked={({ currentTarget }) => { if (!currentTarget.ended) setState((was) => (was === "done" ? "paused" : was)); }}
        onWaiting={() => setSlow(true)} onPlaying={() => setSlow(false)} onCanPlay={() => setSlow(false)} onError={() => { setSlow(false); setState("broken"); }}
      />
      {slow && state === "on" ? <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%, -50%)", padding: "14px 16px", borderRadius: 22, backgroundColor: "#FFFFFF", pointerEvents: "none" }}><Dots /></div> : null}
      {state === "broken" ? (
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14, padding: 20 }}>
          <T w={600} style={{ textAlign: "center" }}>The video did not open.</T><Btn tone="light" icon="again" label="Try again" onPress={() => { setState("new"); film.current?.load(); toggle(); }} />
        </div>
      ) : (
        <div style={{ position: "absolute", left: "50%", bottom: full ? 28 : 10, width: open ? "min(calc(100% - 20px), 460px)" : 56, height: 56, boxSizing: "border-box", padding: 6, borderRadius: 28, overflow: "hidden", display: "flex", alignItems: "center", backgroundColor: "#FFFFFF", boxShadow: "0 3px 12px rgba(59,15,34,0.22)", opacity: seen ? 1 : 0, pointerEvents: seen ? "auto" : "none", transform: `translate(-50%, ${seen ? 0 : 10}px)`, transition: "width 280ms cubic-bezier(.2,.8,.2,1), opacity 200ms, transform 200ms" }}>
          <Press quiet radius={22} onPress={toggle} accessibilityLabel={state === "on" ? "Pause" : state === "done" ? "Again" : "Play"} style={{ width: 44, height: 44, flexShrink: 0 }}>
            <View style={{ height: 44, borderRadius: 22, backgroundColor: C.deep, alignItems: "center", justifyContent: "center" }}><Icon name={state === "on" ? "pause" : state === "done" ? "again" : "play"} size={21} color="#FFFFFF" /></View>
          </Press>
          <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", opacity: open ? 1 : 0, visibility: open ? "visible" : "hidden", transition: "opacity 220ms 90ms" }}>
            <div ref={line} style={{ position: "relative", flex: 1, minWidth: 0, height: 44, margin: "0 8px 0 6px" }}>
              <div style={{ position: "absolute", left: 7, right: 7, top: 19, height: 6, borderRadius: 3, backgroundColor: C.blush, overflow: "hidden" }}><div style={{ width: "calc(var(--at, 0) * 100%)", height: 6, borderRadius: 3, backgroundColor: C.pink }} /></div>
              <div style={{ position: "absolute", left: "calc(var(--at, 0) * (100% - 14px))", top: 15, width: 14, height: 14, borderRadius: 7, backgroundColor: C.deep }} />
              <input
                ref={slider} type="range" className="reach" min={0} max={long || 1} step={0.05} defaultValue={0} aria-label={tr("Time in the video")} aria-valuetext={`${clock(at)} / ${clock(long)}`} onChange={(event) => go(Number(event.target.value))}
                onKeyDown={(event) => { const by = { ArrowRight: 2, ArrowUp: 2, ArrowLeft: -2, ArrowDown: -2 }[event.key]; if (by) { event.preventDefault(); go((film.current?.currentTime ?? 0) + by); } }}
                style={{ position: "absolute", inset: 0, width: "100%", height: "100%", margin: 0, opacity: 0, cursor: "pointer", touchAction: "none" }}
              />
            </div>
            <T s={14} w={600} c={C.grey} style={{ minWidth: 30, textAlign: "center" }}>{clock(at)}</T>
            <Small icon={mute ? "mute" : "speaker"} label={mute ? "Turn the sound on" : "Turn the sound off"} onPress={() => setMute(!mute)} />
            {CAN_FILL ? <Small icon={full ? "small" : "full"} label={full ? "Leave full screen" : "Full screen"} onPress={fill} /> : null}
          </div>
        </div>
      )}
    </div>
  );
}
const Small = ({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) => (
  <Press quiet radius={19} onPress={onPress} accessibilityLabel={label}><View style={{ width: 38, height: 44, alignItems: "center", justifyContent: "center" }}><Icon name={icon} size={20} color={C.ink} /></View></Press>
);
