import assert from "node:assert/strict";
import { test } from "node:test";
import { mp3Seconds, Refused, translate } from "../src/server/sarvam";
import { network, noWaiting } from "./stub";

const done = { json: { translated_text: "வணக்கம்" } };
const refused = (status: number, message: RegExp) => (error: unknown) => error instanceof Refused && error.status === status && message.test(error.message);
const hello = () => translate("नमस्ते", "hi-IN", "ta-IN");

/** Silent MP3 frames that all have the same header. */
function mp3(header: number[], size: number, frames: number): Uint8Array {
  const bytes = new Uint8Array(size * frames);
  for (let i = 0; i < frames; i++) bytes.set(header, i * size);
  return bytes;
}

test("the length of an MP3 is counted from its frames", () => {
  const full = mp3([0xff, 0xfb, 0x90, 0], 417, 100); // 44.1 kHz, 128 kbit/s, 1152 samples a frame
  assert.equal(mp3Seconds(full), 2.61);
  assert.equal(mp3Seconds(mp3([0xff, 0xf3, 0x84, 0], 192, 51)), 1.22); // 24 kHz, 64 kbit/s, 576 samples a frame
  assert.equal(mp3Seconds(new Uint8Array(500)), 0);

  // A title in front of the sound is not sound, even when it looks like a frame.
  const tag = new Uint8Array(10 + 500);
  tag.set([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, 3, 116]);
  tag.set([0xff, 0xfb, 0x90, 0], 10);
  assert.equal(mp3Seconds(Uint8Array.from([...tag, ...full])), 2.61);
});

test("talk goes to Mayura, a letter or a language Mayura lacks goes to Sarvam Translate", async (t) => {
  const asked = network(t, () => done);
  await translate("hello", "hi-IN", "ta-IN");
  await translate("hello", "ur-IN", "en-IN");
  await translate("hello", "hi-IN", "en-IN", undefined, true);
  assert.deepEqual(asked.map(({ body }) => [body.model, body.mode]), [["mayura:v1", "modern-colloquial"], ["sarvam-translate:v1", "formal"], ["sarvam-translate:v1", "formal"]]);
});

test("nothing is spent on words that are already in the right language", async (t) => {
  const asked = network(t, () => done);
  assert.equal(await translate("hello", "en-IN", "en-IN"), "hello");
  assert.equal(asked.length, 0);
});

test("no credits left is said clearly, and not tried again", async (t) => {
  for (const [status, code] of [[402, "x"], [429, "seat_budget_exhausted_error"], [429, "insufficient_quota_error"]] as const) {
    const asked = network(t, () => ({ status, json: { error: { code } } }));
    await assert.rejects(hello, refused(402, /credits/));
    assert.equal(asked.length, 1);
  }
});

test("a refused or missing key is said clearly, and the key is not in the message", async (t) => {
  for (const status of [401, 403]) {
    const asked = network(t, () => ({ status, json: { error: { message: "test-key is wrong" } } }));
    await assert.rejects(hello, (error) => refused(503, /key/)(error) && !(error as Error).message.includes("test-key"));
    assert.equal(asked.length, 1);
  }
  t.after(() => { process.env.SARVAM_API_KEY = "test-key"; });
  process.env.SARVAM_API_KEY = " ";
  const asked = network(t, () => done);
  await assert.rejects(hello, refused(503, /key/));
  assert.equal(asked.length, 0);
});

test("a busy moment at Sarvam is tried again, and the family never sees it", async (t) => {
  noWaiting(t);
  for (const status of [429, 500, 503]) {
    const asked = network(t, (_, count) => (count < 3 ? { status, json: null } : done));
    assert.equal(await hello(), "வணக்கம்");
    assert.equal(asked.length, 3);
  }
});

test("it gives up after three tries, and at once when Sarvam cannot use the request", async (t) => {
  noWaiting(t);
  const busy = network(t, () => ({ status: 503, json: null }));
  await assert.rejects(hello, refused(503, /busy/));
  assert.equal(busy.length, 3);
  const odd = network(t, () => ({ status: 400, json: null }));
  await assert.rejects(hello, refused(422, /./));
  assert.equal(odd.length, 1);
});
