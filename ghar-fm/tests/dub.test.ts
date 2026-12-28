import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { lookAtDub, startDub } from "../src/server/dub";
import { Refused } from "../src/server/sarvam";
import { network, type Asked } from "./stub";

const STORE = "https://files.example/signed";
const film = () => startDub(new Uint8Array([1, 2, 3]), "video/mp4", "od-IN", "female", "family-one");
const studio = (t: TestContext, upload_url: string | undefined = STORE, stored = 201) =>
  network(t, ({ url }) => (url.startsWith("https://files") ? { status: stored, json: {} } : { json: { data: { job_id: "job-7", upload_url } } }));
const started = (asked: Asked[]) => asked.filter(({ url }) => url.endsWith("/start")).length;
const unknown = (error: unknown) => error instanceof Refused && error.status === 404;

test("a video wish never copies the voice of a family member", async (t) => {
  const asked = studio(t);
  await film();
  assert.equal(asked[0]!.body.voice_cloning, false);
  assert.equal(asked[0]!.body.voice_id, "shreya");
  assert.deepEqual(asked[0]!.body.target_langs, ["or-IN"], "dubbing has its own name for Odia");
});

test("our key is not sent to the file storage", async (t) => {
  const asked = studio(t);
  await film();
  const upload = asked.find(({ url }) => url === STORE)!;
  assert.equal(upload.method, "PUT");
  assert.ok(![...upload.headers.values()].some((value) => value.includes("test-key")));
  assert.equal(started(asked), 1);
});

test("a video that did not arrive is not paid for", async (t) => {
  const asked = studio(t, STORE, 403);
  await assert.rejects(film, Refused);
  assert.equal(started(asked), 0);
});

test("a video is only sent over https", async (t) => {
  const asked = studio(t, "http://files.example/signed");
  await assert.rejects(film, Refused);
  assert.equal(asked.length, 1);
});

test("a wish is only shown to the family that made it", async (t) => {
  const asked = studio(t), ticket = await film(), before = asked.length;
  await assert.rejects(lookAtDub(ticket, "family-two"), unknown);
  await assert.rejects(lookAtDub(ticket.replace("job-7", "job-8"), "family-one"), unknown);
  await assert.rejects(lookAtDub("job-7", "family-one"), unknown);
  assert.equal(asked.length, before, "Sarvam was asked about a video of another family");
});

test("a wish is ready when the video itself is, not when the job says so", async (t) => {
  let exports: object[] = [], status = "completed";
  network(t, ({ url }) => ({ json: { data: url.includes("export-status") ? { exports } : url.includes("live-status") ? { status } : { job_id: "job-7", upload_url: STORE } } }));
  const ticket = await film(), look = () => lookAtDub(ticket, "family-one");
  assert.deepEqual(await look(), { state: "working" });
  exports = [{ export_type: "audio", status: "completed", download_url: "https://files.example/sound" }];
  assert.deepEqual(await look(), { state: "working" });
  exports = [{ export_type: "video", status: "completed", download_url: "https://files.example/wish" }];
  assert.deepEqual(await look(), { state: "ready", url: "https://files.example/wish" });
  exports = []; status = "failed";
  assert.deepEqual(await look(), { state: "failed" });
});
