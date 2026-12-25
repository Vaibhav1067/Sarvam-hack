/** The mark of Ghar FM, copied shape by shape from src/lib/ui/sparrow.ts, and the only place in the film that draws it. */
import { Place, at, lerp } from "./stage.js";

const BOX = [8, 26, 248, 202], ROUND = 8;
const BEAK = ["M206 78L250 74L216 108Z", "M216 110L244 128L210 138Z"], BEAK_COLOUR = "#ffc928";
const BODY = "M14 222L149.8 203.2A86 86 0 1 0 56.2 91.5Z", BODY_COLOUR = "#ff5c9a";
const WING = "M50.6 198.2L126.6 187.7A48.2 48.2 0 1 0 74.2 125.2Z", WING_COLOUR = "#ff4818";
const EYE = { x: 176, y: 82, r: 11.5, colour: "#3b0a45" };
/** Where the two halves of the beak turn, and where the voice comes out. */
const HINGE = [204, 104];
export const MOUTH = [252, 104];

/**
 * The sparrow, this high, with the middle of its drawing at the place. As it is drawn in the app the beak is a little open:
 * sing from 0 to 1 opens it further, below 0 closes it. blink from 0 to 1, flap from 0 to 1.
 */
export function sparrow(stage, base, place, height, { sing = 0, blink = 0, flap = 0, shadow = 0 } = {}) {
  const k = height / BOX[3], own = new Place(base.m).by(place.s(k).t(-(BOX[0] + BOX[2] / 2), -(BOX[1] + BOX[3] / 2)).m);
  if (shadow) stage.shade(base, place.t(-6 * k, 8 * k), 176 * k, 176 * k, 88 * k, BODY_COLOUR, { a: shadow });
  const about = (x, y, angle) => own.t(x, y).rz(angle).t(-x, -y);
  stage.path(about(...HINGE, -13 * sing), "beak top", BEAK[0], BOX, ROUND, BEAK_COLOUR);
  stage.path(about(...HINGE, 13 * sing), "beak low", BEAK[1], BOX, ROUND, BEAK_COLOUR);
  stage.path(own, "body", BODY, BOX, ROUND, BODY_COLOUR);
  stage.path(about(120, 140, 24 * flap), "wing", WING, BOX, 0, WING_COLOUR);
  stage.box(own.t(EYE.x, EYE.y).s(1, lerp(1, 0.1, blink)), EYE.r * 2, EYE.r * 2, EYE.r, EYE.colour);
}
/** The mark in the head of a page, 32 high, over the one in the photograph. */
export function head(stage, screen) {
  stage.box(screen.t(39, 31.8, -0.2), 46, 32, 4, "#ffffff");
  sparrow(stage, screen, at(39.6, 31.8, 0), 32);
}
