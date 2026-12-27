// Films the real app, frame by frame, with the time of every frame and of every sound it starts.
import puppeteer from "puppeteer-core"; import { mkdirSync, rmSync, writeFileSync } from "node:fs"; import { resolve } from "node:path"; import { spawn } from "node:child_process"; import ff from "ffmpeg-static";
const only = process.argv.slice(2), BASE = "http://localhost:8092";
const me = (o) => ({ me: JSON.stringify({ id: "11111111-1111-4111-8111-111111111111", name: "Meera", lang: "en-IN", gender: "female", face: "meera", times: ["Evenings", "Weekends"], joined: true, ...o }) });
async function film(name, { state = me({}), path, before, act, mic = "mic.wav", secs, share = false, hold = false }) {
  if (only.length && !only.includes(name)) return;
  const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--no-first-run", "--autoplay-policy=no-user-gesture-required", "--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${resolve(mic)}`, "--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
  try {
  const page = await b.newPage(); await page.setViewport({ width: 393, height: 852, deviceScaleFactor: 2, hasTouch: true });
  const api = []; page.on("response", (r) => { if (r.url().includes("/api/")) api.push(r.url().split("/api/")[1] + " " + r.status()); });
  const errors = []; page.on("pageerror", (e) => errors.push(String(e.message).slice(0, 160)));
  await page.evaluateOnNewDocument((s, share, hold) => {
    for (const [k, v] of Object.entries(s)) if (!localStorage.getItem(k)) localStorage.setItem(k, v);
    const A = window.Audio; window.__snd = []; window.Audio = function (src) { const a = new A(src); a.addEventListener("playing", () => window.__snd.push([Date.now() / 1000, String(a.src).split("/").pop().split("?")[0].slice(0, 40)])); return a; };
    // The phone's own share menu is not there in a headless browser: stand-ins, so the button shows and nothing opens.
    if (share) { Object.defineProperty(Navigator.prototype, "share", { configurable: true, value: () => Promise.resolve() }); Object.defineProperty(Navigator.prototype, "canShare", { configurable: true, value: () => true }); }
    // Mixing the show waits until the camera is rolling.
    if (hold) { let go; const held = new Promise((r) => { go = r; }); window.__go = go; const d = OfflineAudioContext.prototype.decodeAudioData; OfflineAudioContext.prototype.decodeAudioData = function (...a) { return held.then(() => d.apply(this, a)); }; }
  }, state, share, hold);
  const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
  const taps = []; let t0 = 0;
  const at = (s) => wait(t0 * 1000 + s * 1000 - Date.now());
  const press = async (q) => { taps.push([Date.now() / 1000, ...q]); await page.mouse.click(...q); };
  const tap = async (label, exact = false) => { const q = await page.evaluate((label, exact) => { const all = [...document.querySelectorAll('[role="button"],button,[role="tab"],[role="radio"],[role="switch"],a')].filter((e) => e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden"); const e = all.filter((e) => { const t = (e.getAttribute("aria-label") || e.textContent || "").trim(); return exact ? t === label : t.includes(label); }).at(-1); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, label, exact); if (!q) throw new Error("nothing to press: " + label); await press(q); };
  // The one big button of /bolo, whatever language its name is in.
  const big = async () => { const q = await page.evaluate(() => { const e = [...document.querySelectorAll('[role="button"],button')].find((e) => { const r = e.getBoundingClientRect(); return r.width >= 150 && r.width <= 200 && r.height >= 150 && r.height <= 200; }); if (!e) return null; const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); if (!q) throw new Error("no big button"); await press(q); };
  /** Scrolls the page's own scroller gently, so that `text` ends up at the height `where` (0 top, 1 bottom). */
  const glide = (text, where, ms) => page.evaluate((text, where, ms) => new Promise((done) => {
    const e = [...document.querySelectorAll("div")].filter((d) => d.textContent.trim() === text).at(-1); if (!e) return done("no text");
    let box = e.parentElement; while (box && !(box.scrollHeight > box.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(box).overflowY))) box = box.parentElement; if (!box) return done("no scroller");
    const from = box.scrollTop, r = e.getBoundingClientRect(), to = Math.max(0, Math.min(box.scrollHeight - box.clientHeight, from + r.y + r.height / 2 - innerHeight * where)), begun = performance.now();
    const step = (now) => { const k = Math.min(1, (now - begun) / ms); box.scrollTop = from + (to - from) * (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2); if (k < 1) requestAnimationFrame(step); else done(`scrolled ${from} -> ${box.scrollTop}`); };
    requestAnimationFrame(step);
  }), text, where, ms);
  const has = (text, ms = 30000) => page.waitForFunction((t) => document.body.innerText.includes(t), { timeout: ms }, text);
  await page.goto(BASE + path + (path.includes("?") ? "&" : "?") + "glass", { waitUntil: "load" }); await page.waitForFunction(() => document.body.innerText.trim().length > 8); await wait(1800);
  if (before) await before({ tap, big, wait, page, has }).catch(async (e) => { console.log("FAILED", e.message, "| api", api.join(", "), "| errors", errors.join(" / "), "|", (await page.evaluate(() => document.body.innerText)).replace(/\s+/g, " ").slice(0, 700)); throw e; }); taps.length = 0;
  const cdp = await page.createCDPSession(), got = []; cdp.on("Page.screencastFrame", (f) => { got.push([f.metadata.timestamp, Buffer.from(f.data, "base64")]); cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {}); });
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, everyNthFrame: 1 }); await wait(200); t0 = Date.now() / 1000;
  await act({ tap, big, wait, page, at, glide, has }); await at(secs); await wait(150); await cdp.send("Page.stopScreencast");
  const snd = (await page.evaluate(() => window.__snd)).filter(([t]) => t >= t0).map(([t, s]) => [+(t - t0).toFixed(3), s]);
  const text = await page.evaluate(() => document.body.innerText);
  rmSync("clips/" + name, { recursive: true, force: true }); mkdirSync("clips/" + name, { recursive: true });
  const n = Math.round(secs * 30); let k = 0; for (let i = 0; i < n; i++) { const t = t0 + i / 30; while (k + 1 < got.length && got[k + 1][0] <= t + 0.004) k++; writeFileSync(`clips/${name}/${String(i).padStart(4, "0")}.jpg`, got[k][1]); }
  writeFileSync(`clips/${name}.json`, JSON.stringify({ n, snd, taps: taps.map(([t, x, y]) => [+(t - t0).toFixed(3), Math.round(x), Math.round(y)]) })); console.log(name, n, "frames from", got.length, "| sounds", JSON.stringify(snd), "| taps", taps.map(([t]) => (t - t0).toFixed(2)).join(" "), "| api", api.join(", "), "| errors", errors.join(" / ") || "none");
  console.log("  END TEXT:", text.replace(/\s+/g, " ").slice(0, 500));
  } finally { await b.close(); }
}
const demo = (o) => me({ demo: true, ...o });
mkdirSync("clips", { recursive: true });

await film("link", { state: demo({}), path: "/easy", secs: 6.4, share: true, act: async ({ tap, at }) => { await at(1.6); await tap("Make the link"); await at(5.2); await tap("Send on WhatsApp"); } });
await film("bolo", { state: demo({}), path: "/bolo", secs: 7.4, before: async ({ page, wait }) => { await page.waitForFunction(() => [...document.querySelectorAll('[role="button"],button')].some((e) => { const r = e.getBoundingClientRect(); return r.width >= 150 && r.width <= 200 && r.height >= 150; }), { timeout: 30000 }); await wait(1500); }, act: async ({ big, at }) => { await at(1.2); await big(); } });
await film("speak", { state: demo({}), path: "/bolo", secs: 7.6, mic: "mic_d1.wav", before: async ({ big, page, wait }) => { await page.waitForFunction(() => [...document.querySelectorAll('[role="button"],button')].some((e) => { const r = e.getBoundingClientRect(); return r.width >= 150 && r.width <= 200 && r.height >= 150; }), { timeout: 30000 }); await wait(800); const first = await page.evaluate(() => document.body.innerText); await big(); await page.waitForFunction((was) => { const now = window.__snd.length; return now > 0 && document.body.innerText !== was; }, { timeout: 45000 }, first); await wait(1200); }, act: async ({ big, at }) => { await at(0.3); await big(); await at(7.0); await big(); } });
await film("group", { state: demo({}), path: "/send", secs: 6.1, share: true, hold: true, act: async ({ page, at, glide, has }) => { await at(1.6); await page.evaluate(() => window.__go()); await has("Ready to send", 20000); await at(2.6); console.log(await glide("One audio for the family group", 0.2, 1500)); } });
await film("play", { state: demo({}), path: "/home", secs: 5, act: async ({ tap, at }) => { await at(0.8); await tap("Play this week's show"); } });
await film("call", { state: demo({}), path: "/call?name=Dadi&face=dadi&question=" + encodeURIComponent("What was your first job?") + "&reason=" + encodeURIComponent("She told a story about the post office"), secs: 4, act: async () => {} });
await film("english", { state: demo({}), path: "/home", secs: 8.2, before: async ({ tap, wait }) => { await tap("Play this week's show"); await wait(3600); await tap("Flip"); await wait(2600); }, act: async ({ tap, at }) => { await at(0.2); await tap("Next", true); } });
await film("prism", { state: demo({ name: "Dadi", face: "dadi" }), path: "/record", secs: 5.3, mic: "mic_d2.wav", before: async ({ tap, wait, has }) => { await wait(600); await tap("Record", true); await wait(4700); await tap("Stop", true); await wait(1500); await tap("Send", true); await has("Sarvam Prism noticed this", 40000); await wait(1200); }, act: async ({ at, glide }) => { await at(0.7); console.log(await glide("It sounds like you may need someone", 0.5, 1600)); } });
