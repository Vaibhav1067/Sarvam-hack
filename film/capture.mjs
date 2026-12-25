/**
 * Photographs the real pages with the invented family from src/lib/mocks.ts, for the phone in the film.
 * The circles that move are hidden here and drawn by the scenes, at the places written to screens.json.
 *
 *   node film/capture.mjs http://localhost:3105
 */
import { writeFileSync } from "node:fs";
import { openChrome } from "./chrome.mjs";
import { mockFamily, mockNotes } from "../src/lib/mocks.ts";

const origin = process.argv[2] ?? "http://localhost:3105";
const out = new URL("./assets/screens/", import.meta.url);
const ID = "00000000-0000-4000-8000-000000000400";
const now = new Date().toISOString();
const notes = mockNotes.notes.map((note) => ({ ...note, createdAt: now }));
const letter = {
  ...notes[0], id: "00000000-0000-4000-8000-000000000777", source: "letter", status: "transcribing", durationMs: 0,
  memberId: mockFamily.me.id, transcript: null, transcriptEn: null, languageCode: null,
};
const progress = (done) => ({
  id: ID, status: done < 9 ? "voicing" : "ready", done, total: 9, failed: 0, readyLanguages: [],
  message: done < 9 ? "Translated Dadi into Tamil" : "Your show is ready",
});
const wish = {
  id: "00000000-0000-4000-8000-000000000888", memberId: mockFamily.family.members[0].id, status: "ready", error: null,
  originalUrl: "/none.mp4", dubbedUrl: "/none.mp4?ta", createdAt: now,
};

const hide = (selector) => `document.querySelectorAll(${JSON.stringify(selector)}).forEach((e) => (e.style.visibility = "hidden"));`;
const rects = (selector) =>
  `[...document.querySelectorAll(${JSON.stringify(selector)})].map((e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map((n) => +n.toFixed(1)); })`;
const tap = (text, wait = 900) =>
  `[...document.querySelectorAll("button,a")].find((e) => e.textContent.includes(${JSON.stringify(text)})).click(); await new Promise((r) => setTimeout(r, ${wait}));`;

const ROOM = 'ul[aria-label="Your family this week"] li > span:first-child';
const STAGE = "main .isolate[class*='d:'] > *";
/** The offline site has no sound, and says so. The real demo plays. */
const QUIET = `document.querySelectorAll("main p[role=status]").forEach((e) => (e.style.display = "none"));`;
const PLAYER = "main .isolate[class*='d:'] > div";

/** name, path, what the pretend server answers, script before the picture, what to measure */
const SHOTS = [
  ["home", "/", { "/api/families/me": null }, hide(".gather"), rects(".gather")],
  ["room-quiet", "/room", { "/api/notes": { notes: [] } }, hide(ROOM), rects(ROOM)],
  ["room-dadi", "/room", { "/api/notes": { notes: [notes[0]] } }, hide(ROOM), rects(ROOM)],
  ["room-you", "/room", { "/api/notes": { notes: [notes[0], notes[2]] } }, hide(ROOM), rects(ROOM)],
  ["room-full", "/room", {}, hide(ROOM), rects(ROOM)],
  ["record", "/record", {}, hide(`${STAGE}`), rects(STAGE)],
  ["recording", "/record", {}, `${tap("Record", 1800)}${hide(STAGE)}${hide("main p[aria-hidden]")}`, `[...${rects(STAGE)}, ...${rects("main p[aria-hidden] span")}]`],
  ["making", `/episode/${ID}`, { advance: { progress: progress(4) } }, hide("main .isolate, progress, main p"), rects("main .isolate, progress, main p")],
  ["player-host", "/demo", {}, `${tap("தமிழ்", 1800)}${QUIET}${hide(PLAYER)}`, rects(PLAYER)],
  ["player-real", "/demo", {}, `${tap("தமிழ்", 1800)}${tap("आज मैंने", 700)}${QUIET}${hide(PLAYER)}`, rects(PLAYER)],
  ["player-yours", "/demo", {}, `${tap("தமிழ்", 1800)}${tap("மாங்காய்", 700)}${QUIET}${hide(PLAYER)}`, rects(PLAYER)],
  ["letter", "/letter", {}, hide("main .isolate > *"), rects("main .isolate > *")],
  ["letter-read", "/letter", { "/api/notes": { notes: [letter] }, letters: { note: { ...letter, status: "ready", transcript: "प्रिय मीरा,\nआम का\nअचार", languageCode: "hi-IN" } } }, `await new Promise((r) => setTimeout(r, 3500));${hide("main p[lang]")}`, rects("main p[lang]")],
  ["wish", "/wishes", { "/api/wishes": { enabled: true, wishes: [wish] } }, `${hide("li button[aria-label], main video")} window.scrollTo(0, 400);`, `[...${rects("li > *")}, ...${rects("li button")}]`],
  ["call", "/demo", {}, `${tap("தமிழ்", 1800)}${tap("Skip to who", 900)}${hide("main .isolate > *")}`, rects("main .isolate > *")],
];

const only = process.argv[3]?.split(",");
const chrome = await openChrome();
await chrome.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 3, mobile: false });
await chrome.send("Page.enable");
const measured = {};
let script = null;
for (const [name, path, answers, before, measure] of SHOTS) {
  if (only && !only.includes(name)) continue;
  if (script) await chrome.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: script });
  const table = { "/api/families/me": mockFamily, "/api/notes": { notes }, "/api/episodes": { episodes: [] }, "/api/calls": { calls: [] }, "/api/talks": { thisWeek: 2 }, "/api/wishes": { enabled: false, wishes: [] }, ...answers };
  const { identifier } = await chrome.send("Page.addScriptToEvaluateOnNewDocument", {
    source: `{ const real = window.fetch, table = ${JSON.stringify(table)};
      window.fetch = async (url, init) => {
        const path = new URL(url?.url ?? url, location.origin).pathname;
        const key = path in table ? path : Object.keys(table).find((k) => !k.startsWith("/") && path.includes(k));
        if (key && table[key]) return new Response(JSON.stringify(table[key]), { headers: { "content-type": "application/json" } });
        if (path.startsWith("/api/")) return new Response(JSON.stringify({ error: { code: "server_error", message: "" } }), { status: 500, headers: { "content-type": "application/json" } });
        return real(url, init);
      }; }`,
  });
  script = identifier;
  await chrome.send("Page.navigate", { url: origin + path });
  await new Promise((r) => setTimeout(r, 3500));
  await chrome.evaluate(`(async () => { document.querySelectorAll("nextjs-portal").forEach((e) => e.remove()); ${before} })()`);
  measured[name] = await chrome.evaluate(measure);
  await new Promise((r) => setTimeout(r, 250));
  const { data } = await chrome.send("Page.captureScreenshot", { format: "webp", quality: 95 });
  writeFileSync(new URL(`${name}.webp`, out), Buffer.from(data, "base64"));
  console.log(name, JSON.stringify(measured[name]).slice(0, 700));
}
if (!only) writeFileSync(new URL("screens.json", out), JSON.stringify(measured));
await chrome.close();
