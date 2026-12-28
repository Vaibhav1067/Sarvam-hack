import puppeteer from "puppeteer-core";
export const IDS = "pink hotline sports long slant clear round big orange dial recorder".split(" ");
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const open = async (w = 393, h = 852, dpr = 2) => {
  const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--mute-audio"] });
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, deviceScaleFactor: dpr });
  p.on("pageerror", (e) => console.log("PAGE ERROR", e.message.slice(0, 300))); p.on("console", (m) => { if (["error", "warn"].includes(m.type())) console.log(m.type(), m.text().slice(0, 300)); });
  await p.evaluateOnNewDocument(() => { window.__s = []; const play = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__s.push((this.currentSrc || this.src).split("/").pop().split("?")[0].slice(0, 24)); return play.call(this); }; });
  await p.goto("http://localhost:8092/privacy", { waitUntil: "domcontentloaded", timeout: 180000 });
  const me = (player) => p.evaluate((v) => localStorage.setItem("me", v), JSON.stringify({ id: "11111111-1111-4111-8111-111111111111", name: "Meera", lang: "en-IN", gender: "female", face: "meera", times: ["Evenings"], joined: true, player }));
  const press = async (label, nth = -1) => { const at = await p.evaluate((l, nth) => { const el = [...document.querySelectorAll("[role=button],[role=tab],[role=radio]")].filter((e) => (e.getAttribute("aria-label") || e.textContent).startsWith(l) && e.getBoundingClientRect().width).at(nth); if (!el) return null; el.scrollIntoViewIfNeeded?.(); const r = el.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, label, nth); if (!at) return console.log("no button:", label); await p.mouse.click(...at); };
  const go = async (path, ms = 1800) => { await p.goto("http://localhost:8092" + path, { waitUntil: "networkidle2", timeout: 120000 }); await wait(ms); };
  return { b, p, me, press, go };
};
