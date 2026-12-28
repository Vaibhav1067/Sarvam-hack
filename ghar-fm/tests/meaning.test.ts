import assert from "node:assert/strict";
import { test } from "node:test";
import { closeness } from "../src/server/meaning";
import { Refused } from "../src/server/sarvam";
import { network } from "./stub";

/** A meaning that points in one direction only. */
const way = (at: number, size = 768) => Array.from({ length: size }, (_, i) => (i === at ? 1 : 0));

test("the moment that means the same comes out closest, in whatever order the answers arrive", async (t) => {
  const asked = network(t, () => ({ json: { data: [{ index: 2, embedding: way(5) }, { index: 0, embedding: way(5) }, { index: 1, embedding: way(9) }] } }));
  assert.deepEqual(await closeness("Who cooked?", ["मेरी बाइक खराब हो गई", "இன்று சாம்பார் செய்தேன்"]), [0, 1]);
  assert.deepEqual(asked[0]!.body.input, ["task: search result | query: Who cooked?", "title: none | text: मेरी बाइक खराब हो गई", "title: none | text: இன்று சாம்பார் செய்தேன்"]);
});

test("a moment without an answer is not found, instead of stopping the search", async (t) => {
  network(t, () => ({ json: { data: [{ index: 0, embedding: way(5) }, { index: 1, embedding: way(5) }] } }));
  assert.deepEqual(await closeness("Who cooked?", ["I made sambar", "My bike broke"]), [1, 0]);
});

test("a question that was not understood is an error, not an empty list", async (t) => {
  network(t, () => ({ json: { data: [{ index: 0, embedding: way(5, 10) }] } }));
  await assert.rejects(closeness("Who cooked?", ["I made sambar"]), (error) => error instanceof Refused && error.status === 502);
});
