import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as advance } from "@/app/api/wishes/[id]/advance/route";
import { DELETE as remove } from "@/app/api/wishes/[id]/route";
import { GET as list, POST as send } from "@/app/api/wishes/route";
import { WishResponse, WishesResponse, type Language } from "@/lib/contract";
import { sarvamError, type SarvamCall } from "../../scripts/offline/fake-sarvam";
import { call, createFamily, joinFamily, person } from "../helpers/api";
import { mp4, webm } from "../helpers/video";
import { createWorld, type World } from "../helpers/world";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  vi.stubEnv("VIDEO_WISHES_ENABLED", "true");
  vi.stubEnv("DUB_VOICE_FEMALE", "test-female");
  vi.stubEnv("DUB_VOICE_MALE", "test-male");
});

function form(video: BlobPart = webm(), durationMs: number | string = 10_000) {
  const data = new FormData();
  data.set("video", new Blob([video], { type: "video/webm" }), "wish.webm");
  data.set("durationMs", String(durationMs));
  return data;
}
const sendWish = (cookie: string, data = form()) => call(send, { cookie, form: data });
const wishOf = async (response: Response) => WishResponse.parse(await response.json()).wish;
const advanceWish = (cookie: string, id: string) => call(advance, { cookie, method: "POST" }, { id });
const deleteWish = (cookie: string, id: string) => call(remove, { cookie, method: "DELETE" }, { id });
const listFor = async (cookie: string) => WishesResponse.parse(await (await call(list, { cookie })).json());

/** Asha speaks Hindi. Everyone else in the family listens in one of the given languages. */
async function family(...languages: Language[]) {
  const asha = await createFamily("Rao");
  const others = [];
  for (const language of languages) {
    others.push(await joinFamily(asha.data.family.inviteCode, person({ name: "Kavin", language, voiceGender: "male" })));
  }
  return { asha, others };
}

const callsTo = (path: RegExp) => world.sarvam.calls.filter((c) => path.test(c.path));
const creations = () => callsTo(/^\/dubbing\/jobs$/).map((c) => c.body);
const uploadsAndDownloads = () => callsTo(/^\/dubbing-files\//);
const storedFiles = () => [...world.supabase.files.keys()].sort();
const rows = async (table: string) => (await world.db.query(`select * from ${table}`)).rows;

/** Replaces what Sarvam says about the finished files. */
function exportsAre(items: (call: SarvamCall) => [language: string, status: string, url?: string][], job = "completed") {
  world.sarvam.override = (c) => {
    if (c.path.endsWith("/live-status")) {
      return { body: { status: "success", message: "", data: { job_id: "x", status: job, progress: 50 } } };
    }
    if (!c.path.endsWith("/export-status")) return undefined;
    const id = c.path.split("/")[3];
    const exports = items(c).map(([language, status, url], i) => ({
      id: `${id}-${i}`, export_type: "video", target_language: language, status, is_stale: false,
      download_url: url ?? (status === "completed" ? `https://api.sarvam.ai/dubbing-files/${id}/${language}` : undefined),
    }));
    return { body: { status: "success", message: "", data: { exports } } };
  };
}

describe("sending a video wish", () => {
  it("keeps the video privately and asks Sarvam to dub it for the others", async () => {
    const { asha, others } = await family("ta-IN");
    const response = await sendWish(asha.cookie);
    expect(response.status).toBe(201);
    const wish = await wishOf(response);
    expect(wish).toMatchObject({ memberId: asha.data.me.id, status: "dubbing", error: null, dubbedUrl: null });
    expect(wish.originalUrl).toContain("original.webm");
    expect(storedFiles()).toEqual([`ghar-audio/wishes/${asha.data.family.id}/${wish.id}/original.webm`]);
    expect(others[0]!.data.me.language).toBe("ta-IN");

    expect(creations()).toEqual([{
      src_lang: "auto", target_langs: ["ta-IN"], export_options: ["video"], voice_cloning: false,
      voice_id: "test-female", num_speakers: 1, register: "modern-colloquial", editor_flow: false,
      job_name: `wish-${wish.id}`,
    }]);
    expect(callsTo(/\/start$/)).toHaveLength(1);
    expect(await rows("wishes")).toMatchObject([{ languages: ["ta-IN"], status: "dubbing", claimed_at: null }]);
  });

  it("uploads the video without our key", async () => {
    const { asha } = await family("ta-IN");
    await sendWish(asha.cookie);
    const [upload] = uploadsAndDownloads();
    expect(upload!.body).toMatchObject({ method: "PUT", "x-ms-blob-type": "BlockBlob", "content-type": "video/webm" });
    expect(upload!.body).not.toHaveProperty("api-subscription-key");
    expect(upload!.body).not.toHaveProperty("authorization");
  });

  it("notes the cost once, for every language", async () => {
    const { asha } = await family("ta-IN", "en-IN");
    await sendWish(asha.cookie);
    const usage = await rows("usage_log");
    expect(usage).toMatchObject([{ product: "dub", family_id: asha.data.family.id }]);
    expect(Number((usage[0] as { units: string }).units)).toBe(20);
    expect(Number((usage[0] as { estimated_credits: string }).estimated_credits)).toBeCloseTo(20 * (40 / 60), 4);
  });

  it("never clones a voice, and picks the preset that fits the person", async () => {
    const { asha, others } = await family("ta-IN");
    await sendWish(asha.cookie);
    await sendWish(others[0]!.cookie, form(mp4(), 5_000));
    expect(creations().map((b) => b.voice_cloning)).toEqual([false, false]);
    expect(creations().map((b) => b.voice_id)).toEqual(["test-female", "test-male"]);
  });

  it("calls Odia what the dubbing service calls it", async () => {
    const { asha, others } = await family("od-IN");
    const wish = await wishOf(await sendWish(asha.cookie));
    expect(creations()[0]!.target_langs).toEqual(["or-IN"]);

    const done = await wishOf(await advanceWish(others[0]!.cookie, wish.id));
    expect(done.status).toBe("ready");
    expect(done.dubbedUrl).toContain("od-IN");
  });

  it("dubs into at most four languages, each once", async () => {
    const { asha } = await family("ta-IN", "ta-IN", "hi-IN", "en-IN", "te-IN", "kn-IN", "bn-IN");
    await sendWish(asha.cookie);
    expect(creations()[0]!.target_langs).toEqual(["ta-IN", "en-IN", "te-IN", "kn-IN"]);
  });

  it("pays nothing when everyone listens in the speaker's language", async () => {
    const { asha } = await family("hi-IN");
    const wish = await wishOf(await sendWish(asha.cookie));
    expect(wish).toMatchObject({ status: "ready", error: null, dubbedUrl: null });
    expect(world.sarvam.calls).toHaveLength(0);
    expect(await rows("usage_log")).toEqual([]);
  });

  it("needs a family cookie", async () => {
    expect((await call(send, { form: form() })).status).toBe(401);
    expect((await call(list, {})).status).toBe(401);
    expect((await call(advance, { method: "POST" }, { id: crypto.randomUUID() })).status).toBe(401);
    expect((await call(remove, { method: "DELETE" }, { id: crypto.randomUUID() })).status).toBe(401);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it.each([
    ["a text file renamed as a video", form("<html>not a video</html>"), /not a video/],
    ["an accidental tap", form(webm(), 400), /short/],
    ["a video said to be a minute long", form(webm(), 60_000), /15 seconds/],
    ["a WebM longer than it claims", form(webm(120_000), 5_000), /15 seconds/],
    ["an MP4 longer than it claims", form(mp4(120_000), 5_000), /15 seconds/],
    ["a missing length", form(webm(), "soon"), /missing/],
    ["a very large file", form(Buffer.concat([webm(), Buffer.alloc(4_100_000)])), /large/],
  ])("refuses %s before paying for it", async (_, data, message) => {
    const { asha } = await family("ta-IN");
    const response = await sendWish(asha.cookie, data);
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toMatch(message);
    expect(world.sarvam.calls).toHaveLength(0);
    expect(world.supabase.files.size).toBe(0);
  });

  it.each([
    ["switched off", "VIDEO_WISHES_ENABLED"],
    ["missing a preset voice", "DUB_VOICE_FEMALE"],
  ])("is unavailable when it is %s", async (_, setting) => {
    const { asha } = await family("ta-IN");
    vi.stubEnv(setting, "");
    const response = await sendWish(asha.cookie);
    expect(response.status).toBe(503);
    expect((await response.json()).error).toMatchObject({ code: "unavailable", message: expect.stringMatching(/video wishes/i) });
    expect(world.sarvam.calls).toHaveLength(0);
    expect(world.supabase.files.size).toBe(0);
    expect((await listFor(asha.cookie)).enabled).toBe(false);
  });

  it("allows two a day for a person and four for a family", async () => {
    const { asha, others } = await family("hi-IN", "hi-IN");
    const statuses = [];
    for (const cookie of [asha.cookie, asha.cookie, asha.cookie, others[0]!.cookie, others[0]!.cookie, others[1]!.cookie]) {
      statuses.push((await sendWish(cookie)).status);
    }
    expect(statuses).toEqual([201, 201, 429, 201, 201, 429]);
  });
});

describe("offline mode", () => {
  it("sends dubbing, the upload and the download to the fake Sarvam at SARVAM_BASE_URL", async () => {
    vi.stubEnv("SARVAM_BASE_URL", "http://127.0.0.1:4545");
    world.hosts.set("127.0.0.1:4545", (request) => world.sarvam.handle(request));
    const { asha, others } = await family("ta-IN");
    const wish = await wishOf(await sendWish(asha.cookie));
    expect(wish.status).toBe("dubbing");
    expect((await wishOf(await advanceWish(others[0]!.cookie, wish.id))).status).toBe("ready");
    expect(uploadsAndDownloads().map((c) => c.body.method)).toEqual(["PUT", "GET"]);
  });
});

describe("when Sarvam cannot dub it", () => {
  it("keeps the video to watch and says why", async () => {
    const { asha } = await family("ta-IN");
    world.sarvam.override = () => sarvamError(400, "InvalidInputError");
    const response = await sendWish(asha.cookie);
    expect(response.status).toBe(201);
    const wish = await wishOf(response);
    expect(wish.status).toBe("failed");
    expect(wish.error).toMatch(/could not dub/i);
    expect(wish.originalUrl).toBeTruthy();
    expect(storedFiles()).toHaveLength(1);
    expect(await rows("usage_log")).toEqual([]);
  });

  it("does not call Sarvam when today's credits are used up", async () => {
    const { asha } = await family("ta-IN");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 1000)");
    const wish = await wishOf(await sendWish(asha.cookie));
    expect(wish.status).toBe("failed");
    expect(wish.error).toMatch(/tomorrow/);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("refuses to upload to an address that is not https", async () => {
    const { asha } = await family("ta-IN");
    world.sarvam.override = (c) => c.path === "/dubbing/jobs"
      ? { body: { status: "success", message: "", data: { job_id: "dub_1", upload_url: "http://elsewhere.test/up", processing_started: false, voice_cloning: false } } }
      : undefined;
    expect((await wishOf(await sendWish(asha.cookie))).status).toBe("failed");
    expect(callsTo(/\/start$/)).toHaveLength(0);
  });
});

describe("checking on a wish", () => {
  async function sent(...languages: Language[]) {
    const setup = await family(...(languages.length ? languages : (["ta-IN"] as const)));
    const wish = await wishOf(await sendWish(setup.asha.cookie));
    return { ...setup, wish, listener: setup.others[0]! };
  }

  it("fetches each finished dub and gives every listener their own", async () => {
    const { asha, listener, wish } = await sent("ta-IN", "en-IN");
    const done = await wishOf(await advanceWish(listener.cookie, wish.id));
    expect(done).toMatchObject({ status: "ready", error: null });
    expect(done.dubbedUrl).toContain("ta-IN");
    expect(storedFiles()).toEqual(
      ["en-IN.mp4", "original.webm", "ta-IN.mp4"].map((f) => `ghar-audio/wishes/${asha.data.family.id}/${wish.id}/${f}`),
    );
    expect(await rows("wish_dubs")).toHaveLength(2);
    // The speaker hears their own voice, so there is nothing dubbed for them.
    expect((await listFor(asha.cookie)).wishes[0]!.dubbedUrl).toBeNull();
    expect((await listFor(listener.cookie)).wishes[0]!.dubbedUrl).toContain("ta-IN");
    expect(uploadsAndDownloads().every((c) => !("api-subscription-key" in c.body))).toBe(true);
  });

  it("waits while an export is still rendering, even if the job says it is done", async () => {
    const { listener, wish } = await sent("ta-IN", "en-IN");
    exportsAre(() => [["ta-IN", "completed"], ["en-IN", "in_progress", "https://api.sarvam.ai/dubbing-files/early"]]);
    const still = await wishOf(await advanceWish(listener.cookie, wish.id));
    expect(still.status).toBe("dubbing");
    expect(still.dubbedUrl).toContain("ta-IN");
    expect(storedFiles()).toHaveLength(2);
  });

  it("fetches each dub once when two people check at the same moment", async () => {
    const { asha, listener, wish } = await sent();
    const answers = await Promise.all([advanceWish(asha.cookie, wish.id), advanceWish(listener.cookie, wish.id)]);
    expect(answers.map((a) => a.status)).toEqual([200, 200]);
    await advanceWish(asha.cookie, wish.id);
    expect(callsTo(/^\/dubbing-files\//).filter((c) => c.body.method === "GET")).toHaveLength(1);
    expect(await rows("wish_dubs")).toHaveLength(1);
    expect(creations()).toHaveLength(1);
    expect(callsTo(/\/start$/)).toHaveLength(1);
    expect(await rows("usage_log")).toHaveLength(1);
  });

  it("says so when the job fails, and keeps the video", async () => {
    const { listener, wish } = await sent();
    exportsAre(() => [], "failed");
    const failed = await wishOf(await advanceWish(listener.cookie, wish.id));
    expect(failed.status).toBe("failed");
    expect(failed.error).toMatch(/could not dub/i);
    expect(failed.originalUrl).toBeTruthy();
  });

  it("keeps the languages that did arrive when another one fails", async () => {
    const { listener, wish } = await sent("ta-IN", "en-IN");
    exportsAre(() => [["ta-IN", "completed"], ["en-IN", "failed"]], "partial_failure");
    const failed = await wishOf(await advanceWish(listener.cookie, wish.id));
    expect(failed.status).toBe("failed");
    expect(failed.dubbedUrl).toContain("ta-IN");
  });

  it("gives up after twenty minutes and keeps what arrived", async () => {
    const { listener, wish } = await sent("ta-IN", "en-IN");
    exportsAre(() => [["ta-IN", "completed"], ["en-IN", "in_progress"]], "in_progress");
    expect((await wishOf(await advanceWish(listener.cookie, wish.id))).status).toBe("dubbing");

    await world.db.exec("update wishes set created_at = now() - interval '21 minutes'");
    const late = await wishOf(await advanceWish(listener.cookie, wish.id));
    expect(late.status).toBe("failed");
    expect(late.error).toMatch(/too long/);
    expect(late.dubbedUrl).toContain("ta-IN");
  });

  it("gives up on a wish that was never sent", async () => {
    const { listener, wish } = await sent();
    await world.db.exec("update wishes set status = 'uploaded', job_id = null, created_at = now() - interval '21 minutes'");
    expect((await wishOf(await advanceWish(listener.cookie, wish.id))).status).toBe("failed");
  });

  it.each([
    ["is not https", "http://elsewhere.test/dub.mp4"],
    ["is too large", "https://files.sarvam.test/huge"],
    ["is not a video", "https://files.sarvam.test/page"],
  ])("does not store a file whose address or content %s", async (_, url) => {
    const { listener, wish } = await sent();
    world.hosts.set("files.sarvam.test", async (request) =>
      new Response(request.url.endsWith("huge") ? Buffer.concat([webm(), Buffer.alloc(26 * 1024 * 1024)]) : "<html></html>"));
    exportsAre(() => [["ta-IN", "completed", url]]);
    expect((await wishOf(await advanceWish(listener.cookie, wish.id))).status).toBe("dubbing");
    expect(storedFiles()).toHaveLength(1);
    expect(await rows("wish_dubs")).toEqual([]);
  });

  it("belongs to one family only", async () => {
    const { wish } = await sent();
    const other = await createFamily("Iyer");
    expect((await advanceWish(other.cookie, wish.id)).status).toBe(404);
    expect((await deleteWish(other.cookie, wish.id)).status).toBe(404);
    expect((await advanceWish(other.cookie, "nonsense")).status).toBe(404);
    expect((await listFor(other.cookie)).wishes).toEqual([]);
    expect(storedFiles()).toHaveLength(1);
  });
});

describe("listing and deleting", () => {
  it("shows the family's wishes, newest first", async () => {
    const { asha, others } = await family("hi-IN");
    const first = await wishOf(await sendWish(asha.cookie));
    const second = await wishOf(await sendWish(others[0]!.cookie));
    const { enabled, wishes } = await listFor(asha.cookie);
    expect(enabled).toBe(true);
    expect(wishes.map((w) => w.id)).toEqual([second.id, first.id]);
  });

  it("lets only the person who made it delete it, with all its files", async () => {
    const { asha, others } = await family("ta-IN", "en-IN");
    const wish = await wishOf(await sendWish(asha.cookie));
    await advanceWish(asha.cookie, wish.id);
    expect(storedFiles()).toHaveLength(3);

    expect((await deleteWish(others[0]!.cookie, wish.id)).status).toBe(409);
    expect(storedFiles()).toHaveLength(3);

    const response = await deleteWish(asha.cookie, wish.id);
    expect(WishesResponse.parse(await response.json()).wishes).toEqual([]);
    expect(storedFiles()).toEqual([]);
    expect(await rows("wishes")).toEqual([]);
    expect(await rows("wish_dubs")).toEqual([]);
  });

  it("can still be deleted when the feature is switched off", async () => {
    const { asha } = await family("hi-IN");
    const wish = await wishOf(await sendWish(asha.cookie));
    vi.stubEnv("VIDEO_WISHES_ENABLED", "");
    expect((await listFor(asha.cookie)).wishes).toHaveLength(1);
    expect((await deleteWish(asha.cookie, wish.id)).status).toBe(200);
    expect(storedFiles()).toEqual([]);
  });

  it("waits for a check that is under way before deleting", async () => {
    const { asha } = await family("ta-IN");
    const wish = await wishOf(await sendWish(asha.cookie));
    await world.db.exec("update wishes set claimed_at = now()");
    expect((await deleteWish(asha.cookie, wish.id)).status).toBe(409);
    expect(storedFiles()).toHaveLength(1);

    await world.db.exec("update wishes set claimed_at = now() - interval '5 minutes'");
    expect((await deleteWish(asha.cookie, wish.id)).status).toBe(200);
  });
});
