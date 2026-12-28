/** The few pieces every design shares. How they look is up to each design. */
import type { ReactNode } from "react";
import {
  Pressable,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { Lang } from "../show/family";

export type Screen = "home" | "record" | "listen" | "call";
export type DesignProps = {
  start: Screen;
  width: number;
  height: number;
  /** Space kept clear for the clock and the camera, and for the home bar. */
  top: number;
  bottom: number;
  /** How much the frame around the design is shrunk. 1 on a real device. */
  scale: number;
  /** Draws the recording screen part way through, for a still picture. */
  held?: boolean;
};
export const WIDE = 900;

// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------

/** A custom font is one file for each weight, so a face is a font name and not a number. */
export type Faces = Record<Lang, { text: string; bold: string }>;
type SayProps = TextProps & {
  lang?: Lang;
  size?: number;
  bold?: boolean;
  color?: string;
  /** Line height, as a share of the size. Indian scripts get more by themselves. */
  lead?: number;
  face?: string;
  center?: boolean;
  /** Makes it a heading for screen readers. */
  h?: 1 | 2;
  style?: StyleProp<TextStyle>;
};

export function makeSay(faces: Faces, ink: string) {
  return function Say({ lang = "en", size = 17, bold, color = ink, lead, face, center, h, style, ...rest }: SayProps) {
    const leading = lead ?? (lang === "en" ? (size > 28 ? 1.08 : 1.4) : 1.5);
    return (
      <Text
        maxFontSizeMultiplier={1.25}
        {...(h ? { role: "heading", "aria-level": h } : null)}
        {...rest}
        style={[
          {
            fontFamily: face ?? (bold ? faces[lang].bold : faces[lang].text),
            fontSize: size,
            lineHeight: Math.round(size * leading),
            color,
          },
          center ? { textAlign: "center" } : null,
          style,
        ]}
      />
    );
  };
}
export type SayComponent = ReturnType<typeof makeSay>;

/** Words that light up as they are spoken. */
export function Words({ text, into, on, off }: { text: string; into: number; on: string; off: string }) {
  const words = text.split(" ");
  const said = Math.ceil(words.length * into);
  return (
    <>
      <Text style={{ color: on }}>{words.slice(0, said).join(" ")}</Text>
      <Text style={{ color: off }}>{(said && said < words.length ? " " : "") + words.slice(said).join(" ")}</Text>
    </>
  );
}

// ---------------------------------------------------------------------------
// Things to press
// ---------------------------------------------------------------------------

type TapProps = Omit<PressableProps, "style" | "children" | "onPress"> & {
  label: string;
  onPress: () => void;
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  pressed?: StyleProp<ViewStyle>;
};

export function Tap({ label, children, style, pressed, onPress, ...rest }: TapProps) {
  return (
    <Pressable
      role="button"
      aria-label={label}
      {...rest}
      // The touch itself is left out, so a handler with an optional argument never mistakes it for one.
      onPress={() => onPress()}
      style={(state) => [{ minHeight: 44, minWidth: 44 }, style, state.pressed ? (pressed ?? { opacity: 0.75 }) : null]}
    >
      {children}
    </Pressable>
  );
}

/** A drawing that says nothing a screen reader needs. */
export function Art({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View aria-hidden pointerEvents="none" style={style}>
      {children}
    </View>
  );
}

export type IconName = "mic" | "play" | "pause" | "stop" | "phone" | "back" | "next" | "prev" | "check" | "again" | "flip";
const STROKES: Partial<Record<IconName, string>> = {
  back: "M20 12H5M11 5.5 4.5 12l6.5 6.5",
  check: "M4.5 12.5 10 18 19.5 7",
  again: "M5 12a7 7 0 1 0 2.4-5.3M5 3.8v4.4h4.4",
  flip: "M4 9.5h14.5M14.5 5l4.5 4.5M20 14.5H5.5M9.5 19 5 14.5",
};

export function Icon({ name, size = 24, color }: { name: IconName; size?: number; color: string }) {
  const stroke = STROKES[name];
  return (
    <Art style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24">
        {stroke ? (
          <Path d={stroke} fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
        ) : null}
        {name === "play" ? <Path d="M7 4.2v15.6a.9.9 0 0 0 1.4.75l12-7.8a.9.9 0 0 0 0-1.5l-12-7.8A.9.9 0 0 0 7 4.2Z" fill={color} /> : null}
        {name === "pause" ? (
          <>
            <Rect x={5.5} y={4} width={4.6} height={16} rx={1.2} fill={color} />
            <Rect x={13.9} y={4} width={4.6} height={16} rx={1.2} fill={color} />
          </>
        ) : null}
        {name === "stop" ? <Rect x={5} y={5} width={14} height={14} rx={2.4} fill={color} /> : null}
        {name === "next" ? (
          <>
            <Path d="M4.5 5v14a.8.8 0 0 0 1.25.65l10-7a.8.8 0 0 0 0-1.3l-10-7A.8.8 0 0 0 4.5 5Z" fill={color} />
            <Rect x={17} y={4.4} width={3} height={15.2} rx={1} fill={color} />
          </>
        ) : null}
        {name === "prev" ? (
          <>
            <Path d="M19.5 5v14a.8.8 0 0 1-1.25.65l-10-7a.8.8 0 0 1 0-1.3l10-7A.8.8 0 0 1 19.5 5Z" fill={color} />
            <Rect x={4} y={4.4} width={3} height={15.2} rx={1} fill={color} />
          </>
        ) : null}
        {name === "mic" ? (
          <>
            <Rect x={8.4} y={2} width={7.2} height={12.6} rx={3.6} fill={color} />
            <Path d="M5 11.2a7 7 0 0 0 14 0M12 18.4V22M8.6 22h6.8" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
          </>
        ) : null}
        {name === "phone" ? (
          <Path
            d="M7.1 2.6 9.6 7.4a1.6 1.6 0 0 1-.4 2L7.7 10.6a12.6 12.6 0 0 0 5.7 5.7l1.2-1.5a1.6 1.6 0 0 1 2-.4l4.8 2.5c.6.3.9 1 .7 1.7-.5 1.9-2 3.2-4 3.2C10 21.8 2.2 14 2.2 5.900 2.2 3.900 3.500 2.400 5.400 1.900c.7-.2 1.400.1 1.700.7Z"
            fill={color}
          />
        ) : null}
      </Svg>
    </Art>
  );
}

export function Dot({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 10 10">
      <Circle cx={5} cy={5} r={5} fill={color} />
    </Svg>
  );
}
