/**
 *   node film-network/render.mjs out.png --shot dadi [--at 0] [--scale 1] [--samples 48]
 *   node film-network/render.mjs out.mp4 --shot test --to 4 [--from 0] [--fps 30] [--scale .5] [--samples 16]
 */
import { spawn } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { openChrome } from "../film/chrome.mjs";

const { values: o, positionals: [target] } = parseArgs({ allowPositionals: true, options: Object.fromEntries(["shot", "at", "from", "to", "fps", "scale", "samples", "crf"].map((k) => [k, { type: "string" }])) });
const root = fileURLToPath(new URL("..", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".woff2": "font/woff2" };
const film = target.endsWith(".mp4"), fps = Number(o.fps ?? 30), scale = Number(o.scale ?? 1), samples = Number(o.samples ?? (film ? 16 : 48));
const width = Math.round((1920 * scale) / 2) * 2, height = Math.round((1080 * scale) / 2) * 2, from = Number(o.from ?? 0);
const times = film ? Array.from({ length: Math.round((Number(o.to) - from) * fps) }, (_, i) => from + i / fps) : (o.at ?? "0").split(",").map(Number);

const look = film
  ? ["-vf", "vflip,scale=out_color_matrix=bt709:out_range=tv,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709", "-c:v", "libx264", "-preset", "medium", "-crf", o.crf ?? "15", "-pix_fmt", "yuv420p", "-movflags", "+faststart"]
  : ["-vf", times.length > 1 ? `vflip,tile=${Math.min(times.length, 3)}x${Math.ceil(times.length / 3)}:padding=6` : "vflip", "-frames:v", "1"];
const ffmpeg = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${width}x${height}`, "-r", String(fps), "-i", "-", ...look, target], { stdio: ["pipe", "inherit", "inherit"] });
let gone = false;
const done = new Promise((resolve) => ffmpeg.on("close", (code) => { gone = true; resolve(code); }));
ffmpeg.stdin.on("error", () => {});

const server = createServer((request, response) => {
  if (request.method === "POST") {
    const parts = [];
    request.on("data", (part) => parts.push(part));
    request.on("end", () => (gone ? response.writeHead(500).end() : ffmpeg.stdin.write(Buffer.concat(parts), () => response.end("ok"))));
    return;
  }
  const file = join(root, normalize(decodeURIComponent(new URL(request.url, "http://film").pathname)));
  if (!/[\\/]film(-network)?[\\/]/.test(file.slice(root.length - 1)) || !file.startsWith(root) || !existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}`, chrome = await openChrome();
let code = 1;
try {
  await chrome.send("Runtime.enable");
  await chrome.send("Page.navigate", { url: `${address}/film-network/index.html` });
  for (let i = 0; i < 100 && !(await chrome.evaluate("!!window.ready")); i++) await new Promise((r) => setTimeout(r, 100));
  const begin = Date.now();
  const problem = await chrome.evaluate(`window.render(${JSON.stringify({ shot: o.shot, times, width, height, samples, shutter: film ? 0.5 / fps : 0, to: `${address}/frame` })})`);
  const spent = (Date.now() - begin) / 1000;
  console.log(`${times.length} frames of ${width}x${height}, ${samples} samples, in ${spent.toFixed(1)} s, ${(spent / times.length).toFixed(2)} s each${problem ? `, WebGL error ${problem}` : ""}`);
  code = 0;
} catch (error) { console.error(String(error.message ?? error).slice(0, 3000)); }
ffmpeg.stdin.end(); await done; await chrome.close(); server.close(); process.exit(code);
