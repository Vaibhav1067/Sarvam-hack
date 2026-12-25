/** The running order. Every scene is { id, start, length, label, draw(stage, t) }, with t from its own start. label is the side the small print stands on. */
import { opening } from "./scenes/opening.js";
import { site } from "./scenes/site.js";
import { more } from "./scenes/more.js";
import { all } from "./scenes/crowd.js";
import { ending } from "./scenes/ending.js";
import { INK, WHITE, at } from "./stage.js";

export const SCENES = [...opening, ...site, ...more, ...all, ...ending];
export const SECONDS = SCENES.at(-1).start + SCENES.at(-1).length;

export function drawFilm(stage, frameTime, options) {
  const scene = SCENES.findLast((one) => frameTime >= one.start - 1e-6) ?? SCENES[0];
  stage.frame(frameTime, options, (moment) => {
    stage.paper(WHITE);
    scene.draw(stage, moment - scene.start);
    label(stage, scene.label ?? -1);
  });
}

/** In view from the first frame to the last. */
function label(stage, side) {
  stage.flatten();
  stage.box(at(side * 608, 492), 636, 48, 24, WHITE, { a: 0.94 });
  stage.text(at(side * 608, 491), "Invented family. Voices made with Sarvam Bulbul.", { size: 28, weight: 600, color: INK, track: 0 });
}
