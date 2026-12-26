import { existsSync, readFileSync, writeFileSync } from "node:fs";
const key = readFileSync("../../ghar-fm/.env", "utf8").match(/SARVAM_API_KEY=(.+)/)[1].trim().replace(/"/g, "");
for (const [id, text, lang, speaker, pace] of [["meera", "Hello, Dadi? चाय पी ली?", "hi-IN", process.argv[2], 0.98], ["dadi", "अरे, मेरी बच्ची! आ जा... चाय बन रही है।", "hi-IN", "roopa_hi_companion", 0.9], ["dadaji", "सुनो... यहाँ सब ठीक है। बस, घर की बहुत याद आती है।", "hi-IN", "ratan_hi_latenight_warm", 0.92]]) {
  const out = `tts/${id}.wav`; if (existsSync(out)) continue;
  const r = await fetch("https://api.sarvam.ai/text-to-speech", { method: "POST", headers: { "api-subscription-key": key, "content-type": "application/json" }, body: JSON.stringify({ text, language_code: lang, model: "bulbul:v4-flash", speaker, pace, output_audio_codec: "wav", speech_sample_rate: 24000 }) });
  if (!r.ok) { console.log(id, r.status, (await r.text()).slice(0, 600)); continue; }
  const buf = Buffer.from((await r.json()).audios[0], "base64"); writeFileSync(out, buf); console.log(id, ((buf.length - 44) / 48000).toFixed(2) + "s");
}
