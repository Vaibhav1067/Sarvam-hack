import { ImageResponse } from "next/og";
import { LETTERS, WORDS } from "./og-outlines";

export const alt = "Ghar FM, your family's own radio show, in everyone's language";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// The colours of globals.css. A picture cannot read the style sheet.
const INK = "#3b0a45";
const PINK = "#ff5c9a";
const YELLOW = "#ffc928";
const GREEN = "#3ccb7f";
const ORANGE = "#ff8a3d";
const ORCHID = "#dd8bff";

type Circle = { x: number; y: number; r: number; colour: string; letter?: keyof typeof LETTERS };

/** The voices run off the top and sides. No three of them share a spot. */
const VOICES: Circle[] = [
  { x: 150, y: 175, r: 165, colour: PINK, letter: "अ" },
  { x: 400, y: 130, r: 125, colour: YELLOW, letter: "A" },
  { x: 590, y: 215, r: 140, colour: ORANGE, letter: "அ" },
  { x: 790, y: 140, r: 118, colour: ORCHID, letter: "అ" },
  { x: 985, y: 215, r: 128, colour: YELLOW, letter: "অ" },
  { x: 1140, y: 110, r: 100, colour: GREEN, letter: "ಅ" },
];
const MARK: Circle[] = [
  { x: 98, y: 415, r: 18, colour: PINK },
  { x: 119, y: 415, r: 18, colour: YELLOW },
];

/** What one ink gives over another: each channel multiplied. */
function over(a: string, b: string): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16);
  const mixed = [0, 1, 2].map((i) => Math.round((channel(a, i) * channel(b, i)) / 255));
  return `#${mixed.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
}

/** Circles, then every overlap as a shape of its own, cut out of one circle by the other. */
function overprint(circles: Circle[], id: string) {
  const overlaps = circles.flatMap((a, i) =>
    circles.slice(i + 1).filter((b) => Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r).map((b) => ({ a, b })),
  );
  return [
    ...circles.map((c, i) => <circle key={`${id}-${i}`} cx={c.x} cy={c.y} r={c.r} fill={c.colour} />),
    ...overlaps.map(({ a }, i) => (
      <clipPath key={`${id}-clip-${i}`} id={`${id}-${i}`}>
        <circle cx={a.x} cy={a.y} r={a.r} />
      </clipPath>
    )),
    ...overlaps.map(({ a, b }, i) => (
      <circle key={`${id}-over-${i}`} cx={b.x} cy={b.y} r={b.r} fill={over(a.colour, b.colour)} clipPath={`url(#${id}-${i})`} />
    )),
  ];
}

/** Words as outlines, with (x, y) at the start of their baseline. */
const words = ({ d }: { d: string }, x: number, y: number, type: number) => (
  <path d={d} fill={INK} transform={`translate(${x} ${y}) scale(${type / 1000})`} />
);

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#ffffff" }}>
        <svg width={size.width} height={size.height} viewBox={`0 0 ${size.width} ${size.height}`}>
          {overprint(VOICES, "voice")}
          {VOICES.map(({ x, y, r, letter }) => {
            const { d, middle } = LETTERS[letter!];
            const scale = (r * 1.05) / 1000;
            return (
              <path
                key={letter}
                d={d}
                fill={INK}
                transform={`translate(${x - middle[0] * scale} ${y - middle[1] * scale}) scale(${scale})`}
              />
            );
          })}
          {overprint(MARK, "mark")}
          {words(WORDS.name, 150, 428, 40)}
          {words(WORDS.first, 80, 515, 70)}
          {words(WORDS.second, 80, 592, 70)}
        </svg>
      </div>
    ),
    size,
  );
}
