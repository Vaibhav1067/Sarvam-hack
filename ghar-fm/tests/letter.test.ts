import assert from "node:assert/strict";
import { test } from "node:test";
import { readLetter, shorten } from "../src/server/letter";
import { Refused } from "../src/server/sarvam";
import { network, noWaiting } from "./stub";

const photo = () => readLetter(new Uint8Array([0xff, 0xd8, 0xff]), "image/jpeg");

test("an old letter is read page by page, from top to bottom", async (t) => {
  noWaiting(t);
  const pages = [
    { page_num: 2, blocks: [{ reading_order: 1, text: "Your father" }] },
    { page_num: 1, blocks: [{ reading_order: 2, text: "The mangoes\nare ripe." }, { reading_order: 1, text: "# Dear <b>child</b>," }] },
  ];
  const asked = network(t, ({ url }, count) => ({ json: url.endsWith("/parse") ? { job_id: "job" } : url.endsWith("/status") ? { status: count < 3 ? "running" : "completed" } : { documents: [{ pages }] } }));
  assert.equal((await photo()).replace(/\s+/g, " "), "Dear child , The mangoes are ripe. Your father");
  assert.equal(asked.filter(({ url }) => url.endsWith("/parse")).length, 1, "the photo was paid for twice");
});

test("a photo that cannot be read says so", async (t) => {
  noWaiting(t);
  // It says "completed" when asked once more, so that code which misses the first answer fails here at once.
  network(t, ({ url }, count) => ({ json: url.endsWith("/parse") ? { job_id: "job" } : { status: count < 3 ? "failed" : "completed" } }));
  await assert.rejects(photo, (error) => error instanceof Refused && error.status === 422);
});

test("a long letter is cut where a sentence ends, in Hindi too", () => {
  assert.equal(shorten("Short."), "Short.");
  assert.equal(shorten("One two. Three four five", 15), "One two.");
  assert.equal(shorten("आम पक गए। घर आ जाओ बेटा", 15), "आम पक गए।");
  assert.equal(shorten("a".repeat(50), 20), "a".repeat(20));
});
