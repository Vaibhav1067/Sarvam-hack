// Step 1. Draws the body and the glass of each player from parts.html into out/.
import puppeteer from "puppeteer-core"; import { mkdirSync } from "node:fs";
mkdirSync("out", { recursive: true });
const b = await puppeteer.launch({ executablePath: "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", headless: true, args: ["--allow-file-access-from-files"] });
const p = await b.newPage(); p.on("pageerror", (e) => console.log("PAGE ERROR", e.message)); await p.setViewport({ width: 500, height: 900, deviceScaleFactor: 3 });
await p.goto(new URL("parts.html", import.meta.url).href); await p.evaluate(() => document.fonts.ready); await new Promise((r) => setTimeout(r, 800));
for (const el of await p.$$("body > div[id]")) { const id = await el.evaluate((e) => e.id); await el.screenshot({ path: `out/${id}.png`, omitBackground: true }); }
await b.close();
