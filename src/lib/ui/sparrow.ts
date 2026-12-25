/**
 * The mark of Ghar FM: a house sparrow, singing. Its body is a speech bubble and the tail of the
 * bubble is the tail of the bird. The colours are flat, so it looks the same on every background.
 * `src/app/icon.svg` holds the same shapes with a larger eye.
 */
export const SPARROW = {
  /** Left, top, width and height of the drawing. */
  box: [8, 26, 248, 202],
  beak: { d: "M206 78L250 74L216 108ZM216 110L244 128L210 138Z", colour: "#ffc928" },
  body: { d: "M14 222L149.8 203.2A86 86 0 1 0 56.2 91.5Z", colour: "#ff5c9a" },
  wing: { d: "M50.6 198.2L126.6 187.7A48.2 48.2 0 1 0 74.2 125.2Z", colour: "#ff4818" },
  eye: { x: 176, y: 82, r: 11.5, colour: "#3b0a45" },
  /** Beak and body have a line of this width around them, which rounds their corners. */
  round: 8,
} as const;
