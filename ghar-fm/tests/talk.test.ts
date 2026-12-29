import assert from "node:assert/strict";
import { afterEach, beforeEach, test } from "node:test";
import { GET } from "../src/app/api/talk/orgs/[org]/workspaces/[workspace]/apps/[agent]/url+api";
import { Refused } from "../src/server/sarvam";
import { openTalk } from "../src/server/talk";
import { network } from "./stub";

const SETTINGS = { SARVAM_VOICE_KEY: "voice-key", SARVAM_ORG_ID: "org", SARVAM_WORKSPACE_ID: "work", SARVAM_AGENT_ID: "host" };
beforeEach(() => void Object.assign(process.env, SETTINGS));
afterEach(() => Object.keys(SETTINGS).forEach((name) => delete process.env[name]));
const refused = (status: number, words: RegExp) => (error: unknown) => error instanceof Refused && error.status === status && words.test(error.message);

test("the browser gets an address for one talk, and no key", async (t) => {
  const asked = network(t, () => ({ json: { url: "wss://talk.example/once", reference_id: "r1", api_key: "voice-key" } }));
  assert.deepEqual(await openTalk(), { url: "wss://talk.example/once", reference_id: "r1" });
  assert.equal(asked[0]!.headers.get("x-api-key"), "voice-key", "Voice Agents have a key of their own");
  assert.ok(!asked[0]!.url.includes("voice-key"));
});

test("without its settings the host says that you can still record", async (t) => {
  const asked = network(t, () => ({ json: {} }));
  process.env.SARVAM_AGENT_ID = " ";
  await assert.rejects(openTalk, refused(503, /still record a note/));
  assert.equal(asked.length, 0);
});

test("a host that is busy says so in plain words", async (t) => {
  let status = 429;
  network(t, () => ({ status, json: {} }));
  await assert.rejects(openTalk, refused(503, /talking to others/));
  status = 402;
  await assert.rejects(openTalk, refused(503, /no credits/));
  status = 500;
  await assert.rejects(openTalk, refused(503, /still record a note/));
});

test("a talk only starts over a locked connection", async (t) => {
  network(t, () => ({ json: { url: "ws://talk.example/once", reference_id: "r1" } }));
  await assert.rejects(openTalk, refused(502, /try again/));
});

test("a link that is only opened, by a bot or another site, does not ring the host", async (t) => {
  const asked = network(t, () => ({ json: { url: "wss://talk.example/once", reference_id: "r1" } }));
  const knock = (headers: Record<string, string>) => GET(new Request("http://localhost/api/talk/orgs/ghar/workspaces/fm/apps/host/url", { headers }));
  assert.equal((await knock({})).status, 403);
  assert.equal(asked.length, 0);
  assert.equal((await knock({ "x-ghar-fm": "1" })).status, 200);
});
