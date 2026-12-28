import assert from "node:assert/strict";
import { test } from "node:test";
import { dictate } from "../src/server/dictate";
import { network } from "./stub";

const say = () => dictate(new Uint8Array([1, 2, 3]), "audio/webm");

test("Odia goes by one name in the whole app", async (t) => {
  network(t, () => ({ json: { text: " ଭଲ ଅଛି ", language_code: "or-IN" } }));
  assert.deepEqual(await say(), { text: "ଭଲ ଅଛି", lang: "od-IN" });
});

test("words are kept when the language was not recognised", async (t) => {
  network(t, () => ({ json: { text: "hello" } }));
  assert.deepEqual(await say(), { text: "hello", lang: null });
});
