import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as retry } from "@/app/api/notes/[id]/retry/route";
import { GET as list, POST as send } from "@/app/api/notes/route";
import { NoteResponse, NotesResponse } from "@/lib/contract";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { toneWav } from "../../scripts/offline/tone";
import { call, createFamily, joinFamily, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

function form(audio: BlobPart = toneWav(3, 200), durationMs: number | string = 3_000) {
  const data = new FormData();
  data.set("audio", new Blob([audio], { type: "audio/wav" }), "note.wav");
  data.set("durationMs", String(durationMs));
  return data;
}
const sendNote = async (cookie: string, data = form()) => call(send, { cookie, form: data });
const noteOf = async (response: Response) => NoteResponse.parse(await response.json()).note;

describe("sending a note", () => {
  it("stores it privately, transcribes it and translates it for the script", async () => {
    const { cookie, data } = await createFamily();
    const response = await sendNote(cookie);
    expect(response.status).toBe(201);
    const note = await noteOf(response);
    expect(note).toMatchObject({
      memberId: data.me.id, status: "ready", error: null, languageCode: "hi-IN", isNew: true,
      transcript: "आज मैंने आम का अचार डाला है।", transcriptEn: "[en] आज मैंने आम का अचार डाला है।",
    });
    expect([...world.supabase.files.keys()]).toEqual([`ghar-audio/notes/${data.family.id}/${note.id}.wav`]);
  });

  it("needs a family cookie", async () => {
    expect((await call(send, { form: form() })).status).toBe(401);
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it.each([
    ["a file that is not audio", form("<html></html>"), /recording/],
    ["an accidental tap", form(undefined, 400), /short/],
    ["a recording over 28 seconds", form(undefined, 60_000), /28 seconds/],
    ["a missing length", form(undefined, "soon"), /missing/],
    ["a very large file", form(Buffer.concat([toneWav(1, 200), Buffer.alloc(4_300_000)])), /large/],
  ])("refuses %s before paying for it", async (_, data, message) => {
    const { cookie } = await createFamily();
    const response = await sendNote(cookie, data);
    expect(response.status).toBe(400);
    expect((await response.json()).error.message).toMatch(message);
    expect(world.sarvam.calls).toHaveLength(0);
    expect(world.supabase.files.size).toBe(0);
  });

  it("refuses a WAV file that is longer than it claims", async () => {
    const { cookie } = await createFamily();
    expect((await sendNote(cookie, form(toneWav(40, 200), 5_000))).status).toBe(400);
  });

  it("limits how many notes one person sends in a day", async () => {
    const { cookie } = await createFamily();
    const statuses: number[] = [];
    for (let i = 0; i < 13; i++) statuses.push((await sendNote(cookie)).status);
    expect(statuses.slice(0, 12).every((s) => s === 201)).toBe(true);
    expect(statuses[12]).toBe(429);
  }, 20_000);
});

describe("when transcription fails", () => {
  it("keeps the recording and lets the person try again", async () => {
    const { cookie } = await createFamily();
    world.sarvam.override = () => sarvamError(400, "invalid_request_error");
    const failed = await noteOf(await sendNote(cookie));
    expect(failed.status).toBe("failed");
    expect(failed.error).toBeTruthy();
    expect(world.supabase.files.size).toBe(1);

    world.sarvam.override = null;
    const note = await noteOf(await call(retry, { cookie, method: "POST" }, { id: failed.id }));
    expect(note).toMatchObject({ id: failed.id, status: "ready", error: null });
  });

  it("explains that nothing was heard", async () => {
    const { cookie } = await createFamily();
    world.sarvam.override = ({ path }) =>
      path === "/speech-to-text" ? { body: { request_id: "x", transcript: " ", language_code: null } } : undefined;
    const note = await noteOf(await sendNote(cookie));
    expect(note).toMatchObject({ status: "failed" });
    expect(note.error).toMatch(/could not hear/);
  });

  it("uses the member's own language when Saaras is not sure", async () => {
    const { cookie } = await createFamily("Iyer", person({ language: "ta-IN" }));
    world.sarvam.override = ({ path }) =>
      path === "/speech-to-text" ? { body: { request_id: "x", transcript: "அம்மா", language_code: null } } : undefined;
    expect(await noteOf(await sendNote(cookie))).toMatchObject({ status: "ready", languageCode: "ta-IN" });
  });

  it("keeps the note when today's credits are used up", async () => {
    const { cookie } = await createFamily();
    vi.stubEnv("DAILY_CREDIT_LIMIT", "0.0001");
    await world.db.exec("insert into usage_log (product, units, estimated_credits) values ('speak', 1, 1)");
    const note = await noteOf(await sendNote(cookie));
    expect(note.status).toBe("failed");
    expect(note.error).toMatch(/tomorrow/);
  });

  it("does not let another family retry it", async () => {
    const a = await createFamily("Rao");
    const b = await createFamily("Iyer");
    world.sarvam.override = () => sarvamError(400, "invalid_request_error");
    const note = await noteOf(await sendNote(a.cookie));
    expect((await call(retry, { cookie: b.cookie, method: "POST" }, { id: note.id })).status).toBe(404);
  });
});

describe("listing notes", () => {
  it("shows the whole family's notes, newest first, and no other family's", async () => {
    const asha = await createFamily("Rao");
    const kavin = await joinFamily(asha.data.family.inviteCode, person({ name: "Kavin", language: "ta-IN" }));
    const other = await createFamily("Iyer");
    await sendNote(asha.cookie);
    await sendNote(kavin.cookie);
    await sendNote(other.cookie);
    const { notes } = NotesResponse.parse(await (await call(list, { cookie: asha.cookie })).json());
    expect(notes.map((n) => n.memberId)).toEqual([kavin.data.me.id, asha.data.me.id]);
  });
});
