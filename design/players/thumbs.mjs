// Step 3. Photographs each finished player in the running app (npm start in ../../ghar-fm, on port 8092) into out/.
import { writeFileSync } from "node:fs";
import { IDS, open, wait } from "./lib.mjs";
const { b, p, me, press, go } = await open(440, 860, 3);
const rects = {};
for (const id of (process.argv[2]?.split(",") ?? IDS)) {
  await me(id); await go("/listen?show=sample-12&glass"); await press("Play"); await wait(1600);
  const r = await p.evaluate((id) => {
    const img = [...document.querySelectorAll("img")].find((e) => e.src.includes(id + "-body")); if (!img) return null; img.dataset.b = 1;
    let box = img; while (Math.abs(box.getBoundingClientRect().width / box.getBoundingClientRect().height - 350 / 372) > 0.002) box = box.parentElement;
    box.id = "dk"; const d = box.getBoundingClientRect(), u = d.width / 350, q = { x: d.x - 30 * u, y: d.y - 44 * u, width: 410 * u, height: 480 * u }, s = document.createElement("style"); s.textContent = "html,body{background:transparent!important} *{visibility:hidden!important} #dk,#dk *{visibility:visible!important}"; document.head.append(s);
    return [q.x, q.y, q.width, q.height];
  }, id);
  if (!r) { console.log("no body", id); continue; }
  await wait(120); await p.screenshot({ path: `out/${id}-thumb.png`, omitBackground: true }); rects[id] = r;
}
writeFileSync("out/rects.json", JSON.stringify(rects)); await b.close();
