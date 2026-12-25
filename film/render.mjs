/**
 * Renders the film, or a part of it, through headless Chrome and ffmpeg.
 *
 *   node film/render.mjs out.mp4 [--from 0] [--to 44] [--scale 1] [--fps 30] [--samples 20] [--sound file.wav]
 *   node film/render.mjs --still 7.5 out.png
 *   node film/render.mjs --sheet out.jpg [--every 1] [--columns 6] [--at 1.2,3.4]
 */
import { spawn } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { openChrome } from "./chrome.mjs";

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(["from", "to", "scale", "fps", "samples", "sound", "still", "sheet", "every", "columns", "crf", "at"].map((k) => [k, { type: "string" }])),
});
const root = fileURLToPath(new URL(".", import.meta.url));
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webp": "image/webp", ".woff2": "font/woff2" };
let ffmpeg = null, gone = null;

const server = createServer((request, response) => {
  const { pathname } = new URL(request.url, "http://film");
  if (request.method === "POST") {
    const parts = [];
    request.on("data", (part) => parts.push(part));
    request.on("end", () => {
      if (gone) return response.writeHead(500).end("ffmpeg stopped");
      ffmpeg.stdin.write(Buffer.concat(parts), () => response.end("ok"));
    });
    return;
  }
  const file = join(root, normalize(decodeURIComponent(pathname)));
  if (!file.startsWith(root) || !existsSync(file)) return response.writeHead(404).end();
  response.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
  createReadStream(file).pipe(response);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = `http://127.0.0.1:${server.address().port}`;

const chrome = await openChrome();
await chrome.send("Page.navigate", { url: `${address}/index.html?render` });
await chrome.send("Runtime.enable");
for (let i = 0; i < 100 && !(await chrome.evaluate("!!window.ready")); i++) await new Promise((r) => setTimeout(r, 100));
const { seconds } = await chrome.evaluate("window.ready");

const picture = o.still !== undefined || o.sheet !== undefined;
const scale = Number(o.scale ?? (o.sheet ? 1 / 3 : 1)), fps = Number(o.fps ?? 30);
const width = Math.round((1920 * scale) / 2) * 2, height = Math.round((1080 * scale) / 2) * 2;
const from = Number(o.from ?? 0), to = Math.min(Number(o.to ?? seconds), seconds), every = Number(o.every ?? 1);
let times, target, output;
if (o.still !== undefined) {
  times = [Number(o.still)]; target = positionals[0]; output = ["-frames:v", "1"];
} else if (o.sheet !== undefined) {
  times = o.at ? o.at.split(",").map(Number) : Array.from({ length: Math.ceil((to - from) / every) }, (_, i) => from + (i + 0.5) * every);
  const columns = Number(o.columns ?? 6);
  target = o.sheet; output = ["-vf", `vflip,tile=${columns}x${Math.ceil(times.length / columns)}:padding=6:color=gray`, "-frames:v", "1", "-q:v", "3"];
} else {
  const first = Math.round(from * fps), count = Math.round((to - from) * fps);
  times = Array.from({ length: count }, (_, i) => (first + i) / fps); target = positionals[0];
  output = ["-c:v", "libx264", "-preset", "medium", "-crf", o.crf ?? "15", "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-movflags", "+faststart"];
}
const sound = !picture && o.sound ? ["-ss", String(from), "-i", o.sound] : [];
const turn = output.includes("-vf") ? [] : ["-vf", picture ? "vflip" : "vflip,scale=out_color_matrix=bt709:out_range=tv,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"];
ffmpeg = spawn("ffmpeg", ["-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", `${width}x${height}`, "-r", String(fps), "-i", "-", ...sound, ...turn, ...output, ...(sound.length ? ["-c:a", "aac", "-b:a", "256k", "-shortest"] : []), target], { stdio: ["pipe", "inherit", "inherit"] });
const done = new Promise((resolve) => ffmpeg.on("close", (code) => { gone = true; resolve(code); }));
ffmpeg.stdin.on("error", () => {});

const samples = Number(o.samples ?? (picture ? 24 : 20)), begin = Date.now();
const problem = await chrome.evaluate(`window.render(${JSON.stringify({ times, width, height, samples, fps, to: address + "/frame" })})`);
ffmpeg.stdin.end();
const code = await done, spent = (Date.now() - begin) / 1000;
console.log(`${times.length} frames of ${width}x${height} in ${spent.toFixed(1)} s, ${((spent * 1000) / times.length).toFixed(0)} ms each${problem ? `, WebGL error ${problem}` : ""}`);
await chrome.close();
server.close();
process.exit(code);
