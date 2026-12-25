/**
 * A stand-in for the Sarvam speech, translation, chat, Document AI and Dictate APIs. It follows the documented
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
  const reading = fakeReadingAndDictation();

  function answer({ path, body }: SarvamCall): Reply | Promise<Reply> {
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
      case "/v2/systemone":
        return fakeDecisions(body);
      case "/v2/embeddings":
        return fakeEmbeddings(body);
      default:
        return reading({ path, body }) ?? sarvamError(404, "not_found_error");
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
      const body = request.method === "GET" ? {}
        : isForm ? Object.fromEntries(await request.formData())
        : ((await request.json()) as Record<string, unknown>);
      const call = { path: new URL(request.url).pathname, body };
      fake.calls.push(call);
      const reply = (await fake.override?.(call)) ?? (await answer(call));
      return Response.json(reply.body, { status: reply.status ?? 200, headers: reply.headers });
    },
  };
  return fake;
}

// ---------------------------------------------------------------------------
// Document AI Parse and Dictate
// ---------------------------------------------------------------------------

const LETTER = [
  // Out of order on purpose: "reading_order" decides, not the place in the list.
  { layout_tag: "paragraph", reading_order: 2, text: "दो कच्चे आम, एक चम्मच नमक और थोड़ा तेल। तीन दिन धूप में रखो।" },
  { layout_tag: "section-title", reading_order: 1, text: "आम का अचार" },
];

const DICTATE_LANGUAGES = [
  "auto", "hi-IN", "bn-IN", "kn-IN", "ml-IN", "mr-IN", "or-IN", "pa-IN", "ta-IN", "te-IN", "en-IN", "gu-IN",
  "as-IN", "ur-IN", "ne-IN", "kok-IN", "ks-IN", "sd-IN", "sa-IN", "sat-IN", "mni-IN", "brx-IN", "mai-IN", "doi-IN",
];

const docError = (status: number, code: string): Reply => ({
  status, body: { code, message: code, status, request_id: "test", retryable: false },
});

/** A photo or a PDF, told by its first bytes. */
async function isDocument(file: unknown): Promise<boolean> {
  if (!(file instanceof Blob)) return false;
  const start = Buffer.from(await file.slice(0, 12).arrayBuffer()).toString("latin1");
  return /^(\xff\xd8\xff|\x89PNG|%PDF|II\*\0|MM\0\*|RIFF....WEBP)/.test(start);
}

/** A job is still running at the first look and finished at the next, as a real one takes a while. */
function fakeReadingAndDictation() {
  const jobs = new Map<string, number>();
  const usage = (done: number) => ({ pages_total: 1, pages_processed: done, pages_succeeded: done, pages_failed: 0 });

  async function parse(body: Record<string, unknown>): Promise<Reply> {
    if (!(await isDocument(body.file))) return docError(400, "INVALID_REQUEST");
    if (body.output_format && !["html", "md", "json"].includes(String(body.output_format))) return docError(400, "INVALID_REQUEST");
    if (body.content_type && !["printed", "handwritten", "mixed"].includes(String(body.content_type))) return docError(400, "INVALID_REQUEST");
    if (body.model && body.model !== "sarvam-vision-v1") return docError(400, "MODEL_INVALID");
    const jobId = `job-${jobs.size + 1}`;
    jobs.set(jobId, 0);
    return { body: { job_id: jobId, status: "pending", run_id: "run-1" } };
  }

  function job(jobId: string, what: string): Reply {
    const looks = jobs.get(jobId);
    if (looks === undefined) return docError(404, "NOT_FOUND");
    if (what === "status") {
      jobs.set(jobId, looks + 1);
      const status = looks === 0 ? "running" : "completed";
      const at = new Date().toISOString();
      return { body: { job_id: jobId, status, pipeline: "digitise", usage: usage(looks === 0 ? 0 : 1), created_at: at, updated_at: at } };
    }
    if (looks < 2) return docError(409, "RESULTS_NOT_READY");
    return {
      body: {
        job_id: jobId, type: "digitise", status: "completed", usage: usage(1),
        documents: [{ filename: "letter.jpg", page_count: 1, pages: [{ page_num: 1, blocks: LETTER }] }],
      },
    };
  }

  async function dictate(body: Record<string, unknown>): Promise<Reply> {
    const { file, language_code: asked = "auto", mode = "transcribe" } = body;
    if (!(file instanceof Blob) || file.size === 0 || file.size > 10_000_000) return sarvamError(400, "invalid_request_error");
    if (!DICTATE_LANGUAGES.includes(String(asked))) return sarvamError(400, "invalid_request_error");
    if (!["transcribe", "verbatim", "translit", "codemix"].includes(String(mode))) return sarvamError(400, "invalid_request_error");
    const bytes = Buffer.from(await file.arrayBuffer());
    const isWav = bytes.toString("latin1", 0, 4) === "RIFF";
    const seconds = isWav ? (bytes.length - 44) / bytes.readUInt32LE(28) : 3;
    if (seconds > 30) return sarvamError(400, "invalid_request_error");
    const text = "How does Dadi make her mango pickle?";
    return {
      body: {
        request_id: "test", model: "dictate-v1-2026-11-04", transcript: text, text,
        language_code: asked === "auto" ? "en-IN" : asked, corrections: [],
        usage: { audio_duration_s: Number(seconds.toFixed(3)), words: 7 },
      },
    };
  }

  return ({ path, body }: SarvamCall): Reply | Promise<Reply> | undefined => {
    if (path === "/doc-ai/v1/job/parse") return parse(body);
    if (path === "/v2/dictate") return dictate(body);
    const [, jobId, what] = path.match(/^\/doc-ai\/v1\/job\/([^/]+)\/(status|results)$/) ?? [];
    return jobId && what ? job(jobId, what) : undefined;
  };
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

// Sarvam Prism and EmbeddingGemma 2.

const ALARMING = /\b(fell|fallen|hospital|cannot breathe|can't breathe|chest pain|bleeding)\b/i;
const SAD = /\b(sad|died|passed away|worried|cried|crying|alone|miss you|hurts)\b/i;
const HAPPY = /\b(happy|glad|won|passed|flowered|festival|wedding)\b/i;

type FakeQuestion = { type?: string; instructions?: unknown; criteria?: Record<string, unknown> };

/** Sure of a worry only for plain alarming words, and of nothing clever. */
function fakeDecisions(body: Record<string, unknown>): Reply {
  const questions = Object.entries((body.questions ?? {}) as Record<string, FakeQuestion>);
  const isAskable = ({ type, instructions, criteria }: FakeQuestion) =>
    (type === "noul" && Boolean(instructions || criteria)) ||
    (type === "choice" && Object.keys(criteria ?? {}).length >= 2);
  if (body.model !== "sarvam-prism" || body.state === undefined || !questions.length ||
      !questions.every(([, question]) => isAskable(question))) {
    return sarvamError(422, "unprocessable_entity_error");
  }

  const state = typeof body.state === "string" ? body.state : JSON.stringify(body.state);
  const mood = ALARMING.test(state) || SAD.test(state) ? "sad or serious" : HAPPY.test(state) ? "happy" : "ordinary";
  const answers = Object.fromEntries(questions.map(([id, { type, criteria }]) => {
    if (type === "noul") return [id, { type, noul: ALARMING.test(state) ? 0.96 : 0.04 }];
    const options = Object.keys(criteria!);
    const choice = options.includes(mood) ? mood : options[0]!;
    const probabilities = Object.fromEntries(options.map((o) => [o, o === choice ? 0.9 : 0.1 / (options.length - 1)]));
    return [id, { type, choice, confidence: 0.85, probabilities }];
  }));
  const tokens = Math.ceil(JSON.stringify(body).length / 4);
  return { body: { model: body.model, answers, usage: { input_tokens: tokens, output_tokens: 0 } } };
}

/** The same text always gives the same vector, and texts that share words give similar ones. */
function fakeVector(text: string): number[] {
  const vector = new Array<number>(768).fill(0);
  const words = text.replace(/^(title: none \| text: |task: search result \| query: )/, "").toLowerCase();
  for (const word of words.match(/\p{L}{3,}/gu) ?? []) {
    let hash = 0;
    for (const letter of word) hash = (hash * 31 + letter.codePointAt(0)!) % 767;
    vector[hash]! += 1;
  }
  // Text without a single word still has a direction of its own.
  const length = Math.hypot(...vector);
  if (!length) vector[767] = 1;
  return length ? vector.map((n) => n / length) : vector;
}

function fakeEmbeddings(body: Record<string, unknown>): Reply {
  const { model, input } = body;
  if (model !== "embeddinggemma-2" || !Array.isArray(input) || !input.length || !input.every((t) => typeof t === "string" && t)) {
    return sarvamError(400, "invalid_request_error");
  }
  const tokens = Math.ceil(input.join(" ").length / 4);
  return {
    body: {
      object: "list", model,
      data: input.map((text: string, index) => ({ object: "embedding", index, embedding: fakeVector(text) })),
      usage: { prompt_tokens: tokens, total_tokens: tokens },
    },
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
