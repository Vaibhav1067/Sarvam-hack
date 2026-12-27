/** One key of the player. It goes down under the finger and comes up again. */
import { LinearGradient } from "expo-linear-gradient";
import { memo, useEffect, useId, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import Svg, { Defs, Path, Stop, LinearGradient as SvgGradient } from "react-native-svg";
import { feel } from "../lib/feel";
import { Icon, type IconName } from "../ui/icons";
import { T } from "../ui/kit";
import { CALL, RED, type Look, type Skin } from "./skins";
import { tr } from "../lib/words";
import { fitting } from "../ui/theme";

export type KeyDef = { id: string; icon: IconName; label: string; tone?: "call" | "red"; /** Stays down by itself, like Record. */ down?: boolean; lit?: boolean; off?: boolean; onPress: () => void };

/** How far a key stands out of the player. */
const HIGH = 5;
/** A slanted key, drawn as a shape because Android can't lean a box. */
const LEAN = 14;
const slab = (w: number, h: number, r: number) => {
  const a = Math.hypot(LEAN, h), x = (LEAN / a) * r, y = (h / a) * r;
  return `M${LEAN + r} 0H${w - r}Q${w} 0 ${w - x} ${y}L${w - LEAN + x} ${h - y}Q${w - LEAN} ${h} ${w - LEAN - r} ${h}H${r}Q0 ${h} ${x} ${h - y}L${LEAN - x} ${y}Q${LEAN} 0 ${LEAN + r} 0Z`;
};

/** A coloured key that can't be pressed yet is darker. It must stay solid, or the body would show through it. */
const mix = (hex: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.76 + [11, 3, 6][(i - 1) / 2]!).toString(16).padStart(2, "0")).join("")}`;
const asleep = (look: Look): Look => ({ ...look, up: [mix(look.up[0]), mix(look.up[1]), mix(look.up[2])], edge: mix(look.edge), shine: mix(look.shine) });

export const Key = memo(function Key({ def, skin, i, u }: { def: KeyDef; skin: Skin; i: number; u: number }) {
  const slot = skin.slots[i]!, awake = def.tone === "red" ? RED : def.tone === "call" ? skin.call ?? CALL : slot.look ?? skin.plain, look = def.off && def.tone ? asleep(awake) : awake;
  const held = useSharedValue(0), glow = useSharedValue(0), own = useId().replace(/\W/g, "");
  useEffect(() => { held.value = withTiming(def.down ? 1 : 0, { duration: 80 }); }, [def.down, held]);
  useEffect(() => { glow.value = def.lit ? withRepeat(withTiming(1, { duration: 1100 }), -1, true) : withTiming(0); }, [def.lit, glow]);
  const cap = useAnimatedStyle(() => ({ transform: [{ translateY: held.value * 4 * u }] }));
  const edge = useAnimatedStyle(() => ({ height: HIGH * u * (1 - held.value * 0.85) }));
  const dark = useAnimatedStyle(() => ({ opacity: held.value }));
  const halo = useAnimatedStyle(() => ({ opacity: glow.value }));
  const w = slot.w * u, h = slot.h * u, r = slot.r * u, ink = def.off ? look.dim : look.ink, name = tr(def.label), text = fitting(name, w - 6 * u, (slot.text ?? 13) * u), under = fitting(name, w + 18 * u, 13 * u);
  const face = (
    <>
      <Icon name={def.icon} size={(slot.icon ?? 21) * u} color={ink} />
      {slot.under ? null : <T s={text} w={600} c={ink} numberOfLines={1} style={{ lineHeight: (slot.text ?? 13) * u * 1.23 }}>{def.label}</T>}
    </>
  );
  const middle = { flex: 1, alignItems: "center" as const, justifyContent: "center" as const, gap: (slot.r > 18 ? 1 : 3) * u };
  let body: ReactNode;
  if (slot.slant) {
    const d = slab(slot.w, slot.h, slot.r), id = `cap${own}`;
    const shape = (fill: string) => <Svg width={w} height={h} viewBox={`0 0 ${slot.w} ${slot.h}`} style={StyleSheet.absoluteFill}><Path d={d} fill={fill} /></Svg>;
    body = (
      <View style={{ width: w, height: h }}>
        <View style={{ position: "absolute", top: HIGH * u, width: w, height: h }}>{shape(look.edge)}</View>
        <Animated.View style={[{ width: w, height: h }, cap]}>
          <Svg width={w} height={h} viewBox={`0 0 ${slot.w} ${slot.h}`} style={StyleSheet.absoluteFill}>
            <Defs><SvgGradient id={id} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={look.up[0]} /><Stop offset="0.62" stopColor={look.up[1]} /><Stop offset="1" stopColor={look.up[2]} /></SvgGradient></Defs>
            <Path d={d} fill={`url(#${id})`} />
            <Path d={`M${LEAN + slot.r} 0.8H${slot.w - slot.r}`} stroke={look.shine} strokeWidth={1.6} strokeLinecap="round" />
          </Svg>
          <Animated.View style={[StyleSheet.absoluteFill, dark]}>{shape(look.dark)}</Animated.View>
          <View style={middle}>{face}</View>
        </Animated.View>
      </View>
    );
  } else if (slot.r > 18) {
    // A round key is two discs, one above the other.
    body = (
      <View style={{ width: w, height: h }}>
        <View style={{ position: "absolute", top: HIGH * u, width: w, height: h, borderRadius: r, backgroundColor: look.edge, boxShadow: "0 3px 5px rgba(0,0,0,0.45)" }} />
        <Animated.View style={[{ width: w, height: h, borderRadius: r, overflow: "hidden", backgroundColor: look.up[1] }, cap]}>
          <LinearGradient colors={[...look.up]} locations={[0, 0.62, 1]} style={middle}>
            <Animated.View style={[StyleSheet.absoluteFill, { borderRadius: r, backgroundColor: look.dark, boxShadow: "inset 0 5px 7px rgba(0,0,0,0.38)" }, dark]} />
            {face}
          </LinearGradient>
          <View style={[StyleSheet.absoluteFill, { borderRadius: r, boxShadow: `inset 0 1.5px 0.5px ${look.shine}` }]} />
        </Animated.View>
      </View>
    );
  } else {
    const glassy = look.edge.startsWith("rgba");
    body = (
      <Animated.View style={[{ width: w, height: h + HIGH * u, borderRadius: r, overflow: "hidden", backgroundColor: glassy ? "transparent" : look.edge, boxShadow: glassy ? "0 2px 4px rgba(60,70,110,0.35)" : "0 2px 3px rgba(0,0,0,0.6)" }, cap]}>
        <LinearGradient colors={[...look.up]} locations={[0, 0.62, 1]} style={middle}>
          <View style={{ position: "absolute", left: 6, right: 6, top: 0, height: 1.5, borderRadius: 1, backgroundColor: look.shine }} />
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: look.dark, boxShadow: "inset 0 5px 7px rgba(0,0,0,0.38)" }, dark]} />
          {face}
        </LinearGradient>
        <Animated.View style={[{ backgroundColor: look.edge }, edge]} />
      </Animated.View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={tr(def.label)} accessibilityState={{ disabled: def.off }} disabled={def.off}
      style={{ position: "absolute", left: slot.x * u, top: slot.y * u, width: w, height: h + (slot.under ? 28 : HIGH) * u }}
      onPressIn={() => { held.value = withTiming(1, { duration: 60 }); feel.key(); }} onPressOut={() => { held.value = withTiming(def.down ? 1 : 0, { duration: 120 }); }} onPress={def.onPress}
    >
      <Animated.View pointerEvents="none" style={[{ position: "absolute", left: 0, right: 0, top: 0, height: h + HIGH * u, borderRadius: slot.r > 18 ? r : 10 * u, boxShadow: "0 0 20px 6px #6DFFB0" }, halo]} />
      {body}
      {slot.under ? <T s={under} w={600} c={slot.under} numberOfLines={1} style={{ position: "absolute", left: -10 * u, width: w + 20 * u, maxWidth: "none", top: h + 8 * u, textAlign: "center", lineHeight: 16 * u, opacity: def.off ? 0.6 : 1 }}>{def.label}</T> : null}
    </Pressable>
  );
});
