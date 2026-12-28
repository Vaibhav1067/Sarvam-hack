import assert from "node:assert/strict";
import { test } from "node:test";
import { POST } from "../src/app/api/hear+api";
import { feelingOf } from "../src/server/prism";
import { network, noWaiting } from "./stub";

const answers = (noul: number, choice = "ordinary") => ({ json: { answers: { worried: { noul }, mood: { choice } } } });

test("a fall is worth a call, and cooking is not", async (t) => {
  network(t, () => answers(0.57, "serious"));
  assert.deepEqual(await feelingOf("मैं गिर गई", "I fell"), { worried: true, mood: "serious" });
  network(t, () => answers(0.4, "happy"));
  assert.deepEqual(await feelingOf("अचार बनाया", "I made pickle"), { worried: false, mood: "happy" });
});

test("a mood nobody knows counts as ordinary", async (t) => {
  for (const mood of ["furious", "toString"]) {
    network(t, () => answers(0, mood));
    assert.equal((await feelingOf("hello", "hello"))?.mood, "ordinary");
  }
});

test("a voice note still goes on when Prism fails", async (t) => {
  noWaiting(t);
  for (const broken of [{ status: 500, json: null }, { status: 402, json: null }, { json: {} }]) {
    const asked = network(t, ({ url }) => {
      if (url.endsWith("/speech-to-text")) return { json: { transcript: "अचार बनाया", language_code: "hi-IN" } };
      if (url.endsWith("/translate")) return { json: { translated_text: "I made pickle" } };
      return broken;
    });
    const response = await POST(new Request("http://localhost/api/hear", { method: "POST", body: JSON.stringify({ guest: true, type: "audio/webm", audio: "AAAA", to: ["en-IN"] }) }));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { text: "अचार बनाया", lang: "hi-IN", said: { "en-IN": "I made pickle" } });
    assert.ok(asked.some(({ url }) => url.endsWith("/systemone")), "Prism was never asked");
  }
});
