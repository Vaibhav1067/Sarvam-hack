/** Everything we ask Sarvam. Runs on the server only: the key is read here and nowhere else. */
import { fromBase64 } from "../lib/bytes";
import { voiceFor, type Gender, type Lang } from "../lib/languages";

const BASE = "https://api.sarvam.ai";
const TRIES = 3;

/** Worded for the person using the app. Never holds what anybody said. */
export class Refused extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

/** One request. Without a body it only looks something up. */
export async function ask<T>(path: string, body?: FormData | Record<string, unknown>, { wait = 40_000, headers = {} }: { wait?: number; headers?: Record<string, string> } = {}): Promise<T> {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new Refused("The server has no Sarvam key yet.", 503);
  const isForm = body instanceof FormData;
  for (let attempt = 1; ; attempt++) {
    let response: Response;
    try {
      response = await fetch(BASE + path, {
        method: body ? "POST" : "GET",
        headers: { "api-subscription-key": key, ...(isForm || !body ? null : { "content-type": "application/json" }), ...headers },
        body: isForm ? body : body && JSON.stringify(body),
        signal: AbortSignal.timeout(wait),
      });
    } catch {
      throw new Refused("Sarvam did not answer in time. Please try again.", 504);
    }
    if (response.ok) return (await response.json()) as T;
    const code = ((await response.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code;
    const empty = response.status === 402 || code === "seat_budget_exhausted_error" || code === "insufficient_quota_error";
    // Only the product and the reason are written down, never the words.
    console.warn(`sarvam ${path} ${response.status} ${code ?? ""}`);
    if (empty) throw new Refused("The Sarvam account has no credits left.", 402);
    if (response.status === 401 || response.status === 403) throw new Refused("Sarvam refused the server's key.", 503);
    if (response.status !== 429 && response.status < 500) throw new Refused("Sarvam could not use that. Try saying it again.", 422);
    if (attempt >= TRIES) throw new Refused("Sarvam is busy. Please try again in a minute.", 503);
    await new Promise((done) => setTimeout(done, 600 * 3 ** (attempt - 1)));
  }
}

export function fileForm(bytes: Uint8Array<ArrayBuffer>, type: string): FormData {
  const form = new FormData(), kind = type.split(";")[0]!;
  form.append("file", new Blob([bytes], { type: kind }), `note.${kind.split("/")[1] ?? "webm"}`);
  return form;
}

/** Saaras: what was said, in the speaker's own language, which it detects. */
export async function hear(audio: Uint8Array<ArrayBuffer>, type: string): Promise<{ text: string; lang: string | null }> {
  const form = fileForm(audio, type);
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  const { transcript, language_code } = await ask<{ transcript: string; language_code: string | null }>("/speech-to-text", form);
  return { text: transcript.trim(), lang: language_code };
}

const MAYURA = new Set(["bn-IN", "en-IN", "gu-IN", "hi-IN", "kn-IN", "ml-IN", "mr-IN", "od-IN", "pa-IN", "ta-IN", "te-IN"]);

/** Mayura: the same words in another language, the way people talk at home. */
export async function translate(text: string, from: string, to: string, gender?: Gender, written = false): Promise<string> {
  if (from === to || !text.trim()) return text;
  // Everyday speech goes to Mayura. A letter keeps its written tone, with Sarvam Translate.
  const everyday = !written && MAYURA.has(from) && MAYURA.has(to);
  const { translated_text } = await ask<{ translated_text: string }>("/translate", {
    input: text.slice(0, 1000), source_language_code: from, target_language_code: to,
    model: everyday ? "mayura:v1" : "sarvam-translate:v1", mode: everyday ? "modern-colloquial" : "formal",
    ...(gender ? { speaker_gender: gender === "female" ? "Female" : "Male" } : null),
  });
  return translated_text.trim();
}

/** The same sounds in English letters, for someone who cannot read the script. */
export async function spell(text: string, from: string): Promise<string> {
  if (from === "en-IN") return text;
  const { transliterated_text } = await ask<{ transliterated_text: string }>("/transliterate", {
    input: text.slice(0, 1000), source_language_code: from, target_language_code: "en-IN",
  });
  return transliterated_text.trim();
}

/** Bulbul: a ready-made voice reads the text. Returns an MP3 in base64 and how long it lasts. */
export async function speak(text: string, lang: Lang, who: "host" | Gender): Promise<{ audio: string; secs: number }> {
  const { audios } = await ask<{ audios: string[] }>("/text-to-speech", {
    text: text.slice(0, 2400), language_code: lang, model: "bulbul:v4-flash", speaker: voiceFor(lang, who),
    output_audio_codec: "mp3", enable_preprocessing: true,
  });
  const audio = audios[0];
  if (!audio) throw new Refused("Sarvam sent no sound back.", 502);
  return { audio, secs: mp3Seconds(fromBase64(audio)) };
}

/** Sarvam 105B, answering in the shape we ask for. Null when the answer was cut off or was not JSON, which does happen. */
export async function write<T>(system: string, user: string, name: string, schema: Record<string, unknown>): Promise<T | null> {
  const reply = await ask<{ choices?: { message: { content: string | null } }[] }>("/v2/chat/completions", {
    model: "sarvam-105b", reasoning_effort: "medium", temperature: 0.5, max_tokens: 4000, stream: false,
    messages: [{ role: "system", content: system }, { role: "user", content: user }],
    response_format: { type: "json_schema", json_schema: { name, schema, strict: true } },
  });
  try {
    return JSON.parse(reply.choices?.[0]?.message.content ?? "") as T;
  } catch {
    return null;
  }
}

const RATES: Record<number, number[]> = {
  1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
/** Adds up the frames of an MP3 (layer 3), because the reply does not say how long it is. */
export function mp3Seconds(b: Uint8Array): number {
  let at = 0, secs = 0;
  if (b[0] === 0x49 && b[1] === 0x44 && b[2] === 0x33) at = 10 + ((b[6]! << 21) | (b[7]! << 14) | (b[8]! << 7) | b[9]!);
  while (at + 4 < b.length) {
    const version = (b[at + 1]! >> 3) & 3, rate = b[at + 2]! >> 4, hz = (b[at + 2]! >> 2) & 3;
    if (b[at] !== 0xff || (b[at + 1]! & 0xe0) !== 0xe0 || version === 1 || hz === 3 || !rate || rate === 15) { at++; continue; }
    const first = version === 3, sample = [44100, 48000, 32000][hz]! / (first ? 1 : version === 2 ? 2 : 4), samples = first ? 1152 : 576;
    secs += samples / sample;
    at += Math.floor(((samples / 8) * RATES[first ? 1 : 2]![rate]! * 1000) / sample) + ((b[at + 2]! >> 1) & 1);
  }
  return Math.round(secs * 100) / 100;
}
