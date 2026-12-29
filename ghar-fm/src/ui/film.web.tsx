/** The same in a browser: a small picture of yourself, and a recording light enough to send. */
import { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { toBase64 } from "../lib/bytes";
import type { FilmProps } from "./film";
import { Btn, T } from "./kit";
import { C } from "./theme";

export const LONGEST_WISH = 15;
const TYPES = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/webm;codecs=vp8,opus", "video/webm"];
const FRAME = { width: "100%", aspectRatio: "3 / 4", maxHeight: 420, objectFit: "cover", borderRadius: 20, backgroundColor: C.ink, display: "block" } as const;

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
      {state === "off" ? null : <video ref={box} autoPlay muted playsInline aria-label="What your camera sees" style={{ ...FRAME, transform: "scaleX(-1)" }} />}
      {state === "on" ? <T s={18} w={600} style={{ textAlign: "center" }}>{left} seconds left</T> : null}
      {state === "off" ? <Btn icon="video" label="Open the camera" onPress={() => void look()} /> : state === "ready" ? <Btn tone="red" icon="dot" label="Record your wish" onPress={film} /> : <Btn icon="stop" label="Stop" onPress={() => recorder.current?.stop()} />}
    </View>
  );
}
export const Screen = ({ uri, play, onEnd }: { uri: string; play?: boolean; onEnd?: () => void }) => <video src={uri} controls playsInline autoPlay={play} onEnded={onEnd} aria-label="Your wish in their language" style={{ ...FRAME, objectFit: "contain" }} />;
