/**
 * npm run build-demo
 *
 * Makes the audio of the public demo episode, once, and saves it in public/demo. After
 * that the demo plays for everyone without an account and without spending credits.
 *
 * The people are invented. Their "recordings" are generated voices too, and the demo page
 * says so. Everything after the recordings is the real app: the same routes, prompts and
 * voices that a family gets. The database is in memory, so only SARVAM_API_KEY is needed.
 *
 * npm run build-demo -- --offline   Practice run. Spends nothing and writes to tmp/demo.
 */
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { EpisodeResponse, type EpisodeProgressResponse, type FamilyResponse, type Language, type NewMember, type NoteResponse } from "../src/lib/contract";
import { isOffline, printCredits, startInProcess } from "./offline/in-process";

const LANGUAGES: Language[] = ["hi-IN", "ta-IN", "en-IN"];

/** Speakers here are never the host or a translation voice, so nobody sounds like two people. */
const PEOPLE: { member: NewMember; speaker: string; says: string }[] = [
  {
    member: { name: "Kavin", relation: "Grandson", language: "ta-IN", voiceGender: "male" },
    speaker: "senthil_ta_documentary",
    says: "பாட்டி, நான் இன்று முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகமாகிவிட்டது, ஆனால் என் நண்பர்கள் எல்லோரும் சாப்பிட்டுவிட்டார்கள்.",
  },
  {
    member: { name: "Meera", relation: "Bua", language: "en-IN", voiceGender: "female" },
    speaker: "aditi_en_stories",
    says: "The mango tree outside my window has flowered this week. Every morning it smells like our old courtyard. Today I stood there for ten minutes and forgot my tea.",
  },
  {
    member: { name: "Asha", relation: "Dadi", language: "hi-IN", voiceGender: "female" },
    speaker: "ritu_hi_customer_warm",
    says: "आज मैंने आम का अचार डाला है, बिल्कुल वैसा जैसा तुम्हारे दादाजी को पसंद था। पता है, पहली बार मैंने अचार में नमक की जगह चीनी डाल दी थी! वह पूरी कहानी फिर कभी सुनाऊँगी।",
  },
];

/** Length of an MP3 with a constant bit rate, from the header of its first frame. */
function mp3DurationMs(bytes: Uint8Array): number {
  const at = bytes.findIndex((byte, i) => byte === 0xff && ((bytes[i + 1] ?? 0) & 0xe6) === 0xe2);
  const isMpeg1 = ((bytes[at + 1] ?? 0) & 0x18) === 0x18;
  const rates = isMpeg1
    ? [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
    : [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  const kbps = at < 0 ? 0 : rates[(bytes[at + 2] ?? 0) >> 4];
  if (!kbps) throw new Error("The generated voice is not an MP3 we can measure.");
  return Math.round(((bytes.length - at) * 8) / kbps);
}

async function main() {
  const { db } = await startInProcess();
  Object.assign(process.env, { SESSION_SECRET: randomBytes(32).toString("hex"), DAILY_CREDIT_LIMIT: "40" });
  const target = join(process.cwd(), ...(isOffline ? ["tmp", "demo"] : ["public", "demo"]));

  // Loaded late, because the settings above must be in place first.
  const families = await import("../src/app/api/families/route");
  const joining = await import("../src/app/api/families/join/route");
  const notes = await import("../src/app/api/notes/route");
  const episodes = await import("../src/app/api/episodes/route");
  const advance = await import("../src/app/api/episodes/[id]/advance/route");
  const reading = await import("../src/app/api/episodes/[id]/route");
  const { speak } = await import("../src/lib/sarvam/speak");
  const { getAudio } = await import("../src/lib/db/storage");

  type Handler = (request: Request, context: { params: Promise<Record<string, string>> }) => Promise<Response>;
  async function call<T>(handler: Handler, options: { cookie?: string; json?: unknown; form?: FormData; id?: string; query?: string }) {
    const { cookie, json, form, id, query = "" } = options;
    const request = new Request(`http://localhost/demo${query}`, {
      method: json !== undefined || form ? "POST" : "GET",
      headers: { ...(cookie && { cookie }), ...(json !== undefined && { "content-type": "application/json" }) },
      body: form ?? (json === undefined ? undefined : JSON.stringify(json)),
    });
    const response = await handler(request, { params: Promise.resolve(id ? { id } : {}) as Promise<Record<string, string>> });
    const body = await response.json();
    if (!response.ok) throw new Error(`The app answered ${response.status}: ${JSON.stringify(body)}`);
    return { body: body as T, cookie: response.headers.get("set-cookie")?.split(";")[0] ?? cookie ?? "" };
  }

  let inviteCode = "";
  let cookie = "";
  for (const { member, speaker, says } of PEOPLE) {
    const signedIn: { body: FamilyResponse; cookie: string } = inviteCode
      ? await call<FamilyResponse>(joining.POST, { json: { inviteCode, member } })
      : await call<FamilyResponse>(families.POST, { json: { familyName: "Ghar FM demo", member } });
    inviteCode = signedIn.body.family.inviteCode;
    cookie = signedIn.cookie;

    const path = await speak({ text: says, language: member.language, speaker, scope: { familyId: signedIn.body.family.id } });
    const audio = await getAudio(path);
    const form = new FormData();
    form.set("audio", new Blob([new Uint8Array(audio)], { type: "audio/mpeg" }), "note.mp3");
    form.set("durationMs", String(isOffline ? 6_000 : mp3DurationMs(audio)));
    const { body } = await call<NoteResponse>(notes.POST, { cookie, form });
    if (body.note.status !== "ready") throw new Error(`${member.name}'s note failed: ${body.note.error}`);
    console.log(`${member.name}: ${body.note.transcript}\n  ${body.note.transcriptEn}`);
  }

  let { progress } = (await call<EpisodeProgressResponse>(episodes.POST, { cookie, json: {} })).body;
  const { id } = progress;
  for (let step = 0; progress.status !== "ready"; step++) {
    if (progress.status === "failed" || step > 120) throw new Error(`The episode stopped: ${progress.message}`);
    ({ progress } = (await call<EpisodeProgressResponse>(advance.POST, { cookie, id, json: { language: "ta-IN" } })).body);
    console.log(`${progress.done}/${progress.total} ${progress.message}`);
  }
  if (progress.failed > 0) throw new Error(`${progress.failed} parts have no audio. Nothing was saved. Please run it again.`);

  rmSync(target, { recursive: true, force: true });
  mkdirSync(join(target, "audio"), { recursive: true });
  const demo: Partial<Record<Language, EpisodeResponse>> = {};
  for (const language of LANGUAGES) {
    const { episode } = EpisodeResponse.parse((await call(reading.GET, { cookie, id, query: `?language=${language}` })).body);
    for (const segment of episode.segments) {
      if (!segment.audioUrl) throw new Error(`Part ${segment.position} in ${language} has no audio.`);
      const response = await fetch(segment.audioUrl);
      const bytes = Buffer.from(await response.arrayBuffer());
      const isWav = bytes.subarray(0, 4).toString("latin1") === "RIFF";
      // Named by content, so that a recording shared by all three languages is saved once.
      const name = `${createHash("sha256").update(bytes).digest("hex").slice(0, 16)}.${isWav ? "wav" : "mp3"}`;
      writeFileSync(join(target, "audio", name), bytes);
      segment.audioUrl = `/demo/audio/${name}`;
    }
    demo[language] = { episode };
  }
  writeFileSync(join(target, "episode.json"), `${JSON.stringify(demo, null, 2)}\n`);

  await printCredits(db);
  console.log(`\nSaved to ${target}`);
  await db.close();
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
