/**
 * Liquid glass, for the things that float and the things you press. What you read stays on a plain card, as in Apple's own
 * apps, so that the glass has something to stand out from.
 *   native  iOS 26 and later draws the real thing, and lets it swell and shine under the finger.
 *   drawn   Android and older iPhones get a pane made of light: a bright rim, a sheen and a lit lower edge. No blur.
 *   solid   The web gets a plain surface.
 */
import { GlassContainer, GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from "expo-glass-effect";
import { LinearGradient } from "expo-linear-gradient";
import type { ReactNode } from "react";
import { Platform, StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from "react-native";

type Look = "native" | "drawn" | "solid";
/** "?glass" on the web shows what a phone shows, for checking and for filming. */
const asked = Platform.OS === "web" && typeof window !== "undefined" && window.location?.search.includes("glass");
export const LOOK: Look = Platform.OS === "web" ? (asked ? "drawn" : "solid")
  : Platform.OS === "ios" && isLiquidGlassAvailable() && isGlassEffectAPIAvailable() ? "native" : "drawn";

/** On the web, layers that are placed absolutely would cover plain content such as icons and fields. */
const under = Platform.OS === "web" ? { zIndex: -1 } : null, holder = Platform.OS === "web" ? { zIndex: 0 } : null;

/** The same colour, `up` of the way to white and `a` opaque. */
function shade(hex: string, up: number, a: number) {
  const n = parseInt(hex.slice(1), 16), part = (c: number) => Math.round(c + (255 - c) * up);
  return `rgba(${part(n >> 16)},${part((n >> 8) & 255)},${part(n & 255)},${a})`;
}

type Props = {
  radius: number; style?: StyleProp<ViewStyle>; children?: ReactNode;
  /** A six-digit colour for the glass itself. Clear without it. */
  tint?: string;
  /** Answers to the finger. For anything that can be pressed. */
  interactive?: boolean;
  /** Lets less through, for a pane that words slide under. */
  thick?: boolean;
};

export function Glass({ radius, tint, style, children, interactive, thick }: Props) {
  // The phone may be set to dark, but the app is always light, and so is its glass.
  if (LOOK === "native") return <GlassView glassEffectStyle="regular" colorScheme="light" tintColor={tint} isInteractive={!!interactive} style={[{ borderRadius: radius }, style]}>{children}</GlassView>;
  if (LOOK === "solid") return <View style={[{ borderRadius: radius, backgroundColor: tint ?? "#FFFFFF", boxShadow: "0 3px 12px rgba(138,31,74,0.16)" }, style]}>{children}</View>;
  const body = tint ? [shade(tint, 0.17, 0.94), shade(tint, 0.02, 0.94)] as const
    : thick ? ["rgba(255,255,255,0.93)", "rgba(255,249,251,0.82)", "rgba(255,239,245,0.9)"] as const
      : ["rgba(255,255,255,0.82)", "rgba(255,247,250,0.7)", "rgba(255,238,244,0.76)"] as const;
  return (
    <View style={[holder, { borderRadius: radius, boxShadow: tint ? `0 8px 18px ${shade(tint, 0, 0.26)}, 0 1px 3px ${shade(tint, 0, 0.3)}` : "0 8px 22px rgba(120,24,66,0.17), 0 1px 4px rgba(120,24,66,0.13)" }, style]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, under, { borderRadius: radius, overflow: "hidden" }]}>
        <LinearGradient colors={body} style={StyleSheet.absoluteFill} />
        {/* The sheen that a curved top edge catches. */}
        {tint ? null : <LinearGradient colors={["rgba(255,255,255,0.6)", "rgba(255,255,255,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: "48%", maxHeight: 34 }} />}
        {/* Light that went through the pane gathers at the lower edge. */}
        <LinearGradient colors={tint ? ["rgba(255,255,255,0)", "rgba(255,255,255,0.07)"] : ["rgba(240,67,127,0)", "rgba(240,67,127,0.1)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 16 }} />
      </View>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, under, {
        borderRadius: radius, borderWidth: 1, borderColor: tint ? "rgba(255,255,255,0.2)" : "rgba(255,255,255,0.95)",
        boxShadow: tint ? "inset 1px 1.5px 1px rgba(255,255,255,0.5), inset -1px -1.5px 1px rgba(255,255,255,0.28)"
          : "inset 1.5px 1.5px 1px #FFFFFF, inset -1.5px -1.5px 1.5px rgba(255,255,255,0.9), inset 0 -2px 4px rgba(212,30,96,0.16)",
      }]} />
      {children}
    </View>
  );
}

/** Panes that lie near each other. The phone then draws them in one go, and they do not cast light on each other twice. */
export function Panes({ children, ...rest }: ViewProps) {
  return LOOK === "native" ? <GlassContainer spacing={4} {...rest}>{children}</GlassContainer> : <View {...rest}>{children}</View>;
}
