/**
 * A stand-in for the Sarvam speech, translation and chat APIs. It follows the documented
 * request limits and response shapes, so that a wrong request fails here as well.
 * Used by the tests and by "npm run dev:offline". Never used in production.
 */
import { toneWav } from "./tone";

export type SarvamCall = { path: string; body: Record<string, unknown> };
type Reply = { status?: number; body: unknown; headers?: Record<string, string> };
type Override = (call: SarvamCall) => Reply | undefined | Promise<Reply | undefined>;

export type FakeSarvam = {
  handle: (request: Request) => Promise<Response>;
  calls: SarvamCall[];
  /** Answers that replace the default ones. Return undefined to fall through. */
  override: Override | null;
};

const SAMPLES = [
  { language_code: "hi-IN", transcript: "आज मैंने आम का अचार डाला है।" },
  { language_code: "ta-IN", transcript: "இன்று நான் முதல் முறையாக சாம்பார் செய்தேன்." },
  { language_code: "en-IN", transcript: "The mango tree outside my window has flowered." },
];

export const sarvamError = (status: number, code: string, headers?: Record<string, string>): Reply => ({
  status, headers, body: { error: { message: code, code, request_id: "test" } },
});

export function createFakeSarvam(): FakeSarvam {
  let heard = 0;

  function answer({ path, body }: SarvamCall): Reply {
    switch (path) {
      case "/speech-to-text":
        return { body: { request_id: "test", ...SAMPLES[heard++ % SAMPLES.length] } };
      case "/translate": {
        const input = String(body.input);
        const limit = body.model === "sarvam-translate:v1" ? 2_000 : 1_000;
        if (input.length > limit) return sarvamError(400, "invalid_request_error");
        return {
          body: {
            request_id: "test", source_language_code: body.source_language_code,
            translated_text: `[${String(body.target_language_code).slice(0, 2)}] ${input}`,
          },
        };
      }
      case "/text-to-speech": {
        const text = String(body.text);
        if (text.length > 2_500 || !body.speaker) return sarvamError(400, "invalid_request_error");
        const isLow = /^(shubh|gokul|prajwal|harpreet|ratan|vijay|charan|chetan|nilesh|bimal|bhavik|anand)/.test(String(body.speaker));
        return { body: { request_id: "test", audios: [toneWav(Math.min(8, 1 + text.length / 18), isLow ? 130 : 220).toString("base64")] } };
      }
      case "/v2/chat/completions":
        return { body: chat(fakeChat(body)) };
      default:
        return sarvamError(404, "not_found_error");
    }
  }

  const dubbing = fakeDubbing();
  const fake: FakeSarvam = {
    calls: [],
    override: null,
    async handle(request) {
      if (new URL(request.url).pathname.startsWith("/dubbing")) return dubbing(request, fake);
      if (!request.headers.get("api-subscription-key")) {
        const { status, body } = sarvamError(403, "invalid_api_key_error");
        return Response.json(body, { status });
      }
      const isForm = request.headers.get("content-type")?.startsWith("multipart/form-data");
      const body = isForm
        ? Object.fromEntries(await request.formData())
        : ((await request.json()) as Record<string, unknown>);
      const call = { path: new URL(request.url).pathname, body };
      fake.calls.push(call);
      const reply = (await fake.override?.(call)) ?? answer(call);
      return Response.json(reply.body, { status: reply.status ?? 200, headers: reply.headers });
    },
  };
  return fake;
}

/** Wraps text in the chat completion shape. */
export function chat(content: unknown) {
  return {
    id: "test", object: "chat.completion", created: 0, model: "sarvam-105b",
    choices: [{
      index: 0, finish_reason: "stop",
      message: { role: "assistant", content: typeof content === "string" ? content : JSON.stringify(content) },
    }],
    usage: { prompt_tokens: 900, completion_tokens: 400, total_tokens: 1300 },
  };
}

/** Answers in the shape that the request asks for. */
function fakeChat(body: Record<string, unknown>) {
  const format = body.response_format as { json_schema?: { name?: string } } | undefined;
  switch (format?.json_schema?.name) {
    case "family_story": return fakeStory(body);
    case "family_question": return { question: "Will you tell us the rest of that story?" };
    default: return fakeScript(body);
  }
}

/** "Finds" the note that shares the most longer words with the question. */
function fakeStory(body: Record<string, unknown>) {
  const messages = body.messages as { role: string; content: string }[];
  const { question, members, notes } = JSON.parse(messages.findLast((m) => m.role === "user")!.content) as {
    question: string; members: { id: string }[]; notes: { id: string; told_by: string; text: string }[];
  };
  const words = question.toLowerCase().match(/[a-z]{4,}/g) ?? [];
  const shared = (n: { text: string }) => words.filter((word) => n.text.toLowerCase().includes(word)).length;
  const [note] = notes.toSorted((a, b) => shared(b) - shared(a));
  return note && shared(note) > 0
    ? { found: true, answer: `${note.told_by} told this: ${note.text}`, note_ids: [note.id], ask_member_id: "" }
    : { found: false, answer: "", note_ids: [], ask_member_id: members[0]?.id ?? "" };
}

/** Writes a valid script for whatever notes are in the request. */
function fakeScript(body: Record<string, unknown>) {
  const messages = body.messages as { role: string; content: string }[];
  const input = messages.findLast((m) => m.role === "user")?.content ?? "{}";
  const { notes = [], people = [] } = JSON.parse(input.slice(input.indexOf("{"), input.lastIndexOf("}") + 1)) as {
    notes?: { note_id: string; member_id: string }[]; people?: { member_id: string; name: string }[];
  };
  const nameOf = (memberId: string) => people.find((p) => p.member_id === memberId)?.name ?? "someone";
  return {
    title: "Voices from home",
    intro: "Welcome to Ghar FM. The family has some news today.",
    items: notes.map((n) => ({ note_id: n.note_id, host_lines: [`Here is ${nameOf(n.member_id)}.`] })),
    outro: "That is all from home today.",
    call_member_id: notes[0]?.member_id ?? "",
    call_reason: "Ask to hear the rest of the story.",
  };
}

// ---------------------------------------------------------------------------
// Dubbing. The upload and download addresses are served here too, and the "dub" that
// comes back is the video that was uploaded.
// ---------------------------------------------------------------------------

const DUB_LANGUAGES = ["en-IN", "hi-IN", "bn-IN", "gu-IN", "kn-IN", "ml-IN", "mr-IN", "or-IN", "pa-IN", "ta-IN", "te-IN", "as-IN"];

type DubJob = { targets: string[]; isStarted: boolean; video?: Uint8Array<ArrayBuffer>; contentType?: string };

function fakeDubbing() {
  const jobs = new Map<string, DubJob>();
  let count = 0;
  const data = (content: unknown): Reply => ({ body: { status: "success", message: "ok", data: content } });
  const refuse = (status: number): Reply => ({ status, body: { status: "error", message: "refused", code: "InvalidInputError" } });
  const send = ({ status = 200, body, headers }: Reply) => Response.json(body, { status, headers });

  function answer({ path, body }: SarvamCall, origin: string): Reply {
    if (path === "/dubbing/jobs") {
      const targets = body.target_langs as string[] | undefined;
      const isValid = targets?.length && targets.every((t) => DUB_LANGUAGES.includes(t)) &&
        body.src_lang && (body.voice_cloning !== false || body.voice_id);
      if (!isValid) return refuse(400);
      const id = `dub_${++count}`;
      jobs.set(id, { targets, isStarted: false });
      return data({ job_id: id, upload_url: `${origin}/dubbing-files/${id}`, processing_started: false, voice_cloning: body.voice_cloning });
    }
    const [, , , id = "", action] = path.split("/");
    const job = jobs.get(id);
    if (!job) return refuse(404);
    if (action === "start") {
      if (!job.video) return refuse(400);
      job.isStarted = true;
      return data({ job_id: id, status: "processing" });
    }
    if (action === "live-status") {
      return data({ job_id: id, status: job.isStarted ? "completed" : "queued", progress: job.isStarted ? 100 : 0 });
    }
    const done = job.isStarted ? job.targets : [];
    return data({
      exports: done.map((language) => ({
        id: `${id}-${language}`, export_type: "video", target_language: language, status: "completed",
        is_stale: false, download_url: `${origin}/dubbing-files/${id}/${language}`,
      })),
    });
  }

  /** File storage behind the signed addresses. It must never be sent our key. */
  async function files(request: Request, fake: FakeSarvam, url: URL): Promise<Response> {
    fake.calls.push({ path: url.pathname, body: { method: request.method, ...Object.fromEntries(request.headers) } });
    if (request.headers.has("api-subscription-key")) return send(refuse(403));
    const job = jobs.get(url.pathname.split("/")[2] ?? "");
    if (!job) return send(refuse(404));
    if (request.method === "PUT") {
      job.video = new Uint8Array(await request.arrayBuffer());
      job.contentType = request.headers.get("content-type") ?? "video/mp4";
      return new Response(null, { status: 201 });
    }
    return job.video
      ? new Response(job.video, { headers: { "content-type": job.contentType! } })
      : send(refuse(404));
  }

  return async function handle(request: Request, fake: FakeSarvam): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/dubbing-files/")) return files(request, fake, url);
    if (!request.headers.get("api-subscription-key")) return send(refuse(403));
    const text = await request.text();
    const call = { path: url.pathname, body: text ? (JSON.parse(text) as Record<string, unknown>) : {} };
    fake.calls.push(call);
    return send((await fake.override?.(call)) ?? answer(call, url.origin));
  };
}
