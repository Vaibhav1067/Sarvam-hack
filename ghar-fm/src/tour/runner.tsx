/** Draws Runner on a phone. The shapes are the same as in a browser. */
import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Puppet, STAGE, type Cue, type Shape } from "./puppet";

export function Runner({ size = 96, cue }: { size?: number; cue?: Cue }) {
  const [shapes, setShapes] = useState<Shape[]>([]), puppet = useRef<Puppet | null>(null), still = useRef(false);
  const k = size / STAGE.body, w = STAGE.width * k, h = STAGE.height * k;
  useEffect(() => {
    const me = (puppet.current ??= new Puppet());
    let last = Date.now(), shown = 0, frame = 0, alive = true;
    const loop = () => {
      const now = Date.now();
      me.step((now - last) / 1000);
      last = now;
      // Thirty pictures a second are enough for flat shapes, and leave the phone time for the tape.
      if (now - shown > 30) { shown = now; setShapes(me.draw()); }
      frame = requestAnimationFrame(loop);
    };
    void AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((less) => {
      if (!alive) return;
      still.current = less;
      if (!less) { last = Date.now(); frame = requestAnimationFrame(loop); return; }
      for (let i = 0; i < 60; i++) me.step(1 / 60);
      setShapes(me.draw());
    });
    return () => { alive = false; cancelAnimationFrame(frame); };
  }, []);
  const key = cue?.key, latest = useRef(cue);
  useEffect(() => { latest.current = cue; });
  useEffect(() => {
    const now = latest.current, me = puppet.current;
    if (key === undefined || !now || !me) return;
    me.play(now.act, now);
    if (still.current) { for (let i = 0; i < 50; i++) me.step(1 / 60); setShapes(me.draw()); }
  }, [key]);
  return (
    <View aria-hidden pointerEvents="none" style={{ width: size, height: size }}>
      <Svg width={w} height={h} viewBox={`${STAGE.left} ${STAGE.top} ${STAGE.width} ${STAGE.height}`} style={{ position: "absolute", left: size / 2 + STAGE.left * k, bottom: -(STAGE.height + STAGE.top) * k }}>
        {shapes.map(({ d, fill, stroke, width }, i) => <Path key={i} d={d} fill={fill ?? "none"} stroke={stroke} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />)}
      </Svg>
    </View>
  );
}
