// A temporary narrator from Sarvam, only to time the pictures. Existing files are kept, so nothing is paid for twice.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
const key = readFileSync("../../ghar-fm/.env", "utf8").match(/SARVAM_API_KEY=(.+)/)[1].trim().replace(/"/g, "");
for (const [id, text] of JSON.parse(readFileSync("lines.json", "utf8"))) {
  const out = `tts/${id}.wav`; if (existsSync(out)) continue;
  const r = await fetch("https://api.sarvam.ai/text-to-speech", { method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" }, body: JSON.stringify({ text: text.replace(/Ghar FM/g, "Ghar F M"), language_code: "en-IN", model: "bulbul:v4-flash", speaker: process.argv[2], pace: 0.92, output_audio_codec: "wav", speech_sample_rate: 24000 }) });
  if (!r.ok) { console.log(id, r.status, (await r.text()).slice(0, 300)); break; }
  const buf = Buffer.from((await r.json()).audios[0], "base64"); writeFileSync(out, buf); console.log(id, ((buf.length - 44) / 48000).toFixed(2) + "s");
}
