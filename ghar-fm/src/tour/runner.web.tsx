/** Draws Runner in a browser, on a canvas that is larger than its place, so that a wave is never cut off. */
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { Puppet, STAGE, type Cue } from "./puppet";

export function Runner({ size = 96, cue }: { size?: number; cue?: Cue }) {
  const board = useRef<HTMLCanvasElement>(null), puppet = useRef<Puppet | null>(null), still = useRef(false), paint = useRef<() => void>(() => {});
  const k = size / STAGE.body, w = STAGE.width * k, h = STAGE.height * k;
  useEffect(() => {
    const el = board.current, c = el?.getContext("2d");
    if (!el || !c) return;
    const me = (puppet.current ??= new Puppet()), sharp = Math.min(3, window.devicePixelRatio || 1);
    el.width = Math.round(w * sharp);
    el.height = Math.round(h * sharp);
    paint.current = () => {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, el.width, el.height);
      c.setTransform(k * sharp, 0, 0, k * sharp, -STAGE.left * k * sharp, -STAGE.top * k * sharp);
      c.lineCap = c.lineJoin = "round";
      for (const { d, fill, stroke, width } of me.draw()) { const path = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(path); } else { c.strokeStyle = stroke!; c.lineWidth = width!; c.stroke(path); } }
    };
    still.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Whoever asked for less movement sees it stand, or point, without the way there.
    if (still.current) { for (let i = 0; i < 60; i++) me.step(1 / 60); paint.current(); return; }
    let last = performance.now(), frame = 0;
    const loop = (now: number) => { me.step((now - last) / 1000); last = now; paint.current(); frame = requestAnimationFrame(loop); };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [h, k, w]);
  const key = cue?.key, latest = useRef(cue);
  useEffect(() => { latest.current = cue; });
  useEffect(() => {
    const now = latest.current, me = puppet.current;
    if (key === undefined || !now || !me) return;
    me.play(now.act, now);
    if (still.current) { for (let i = 0; i < 50; i++) me.step(1 / 60); paint.current(); }
  }, [key]);
  return (
    <View aria-hidden pointerEvents="none" style={{ width: size, height: size }}>
      <canvas ref={board} style={{ position: "absolute", left: size / 2 + STAGE.left * k, bottom: -(STAGE.height + STAGE.top) * k, width: w, height: h, pointerEvents: "none" }} />
    </View>
  );
}
