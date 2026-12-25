import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "../../scripts/offline/database";
import { createFakeSarvam } from "../../scripts/offline/fake-sarvam";
import { createFakeSupabase, type FakeSupabase } from "../../scripts/offline/fake-supabase";
import { SAMPLE_CODE, addSampleFamily } from "../../scripts/offline/sample-family";
import { serve, type Service } from "../../scripts/offline/serve";
import type { PGlite } from "@electric-sql/pglite";

let db: PGlite;
let supabase: FakeSupabase;
let service: Service;
beforeAll(async () => {
  db = await createDatabase();
  supabase = createFakeSupabase(db);
  service = await serve(supabase.handle, 0);
}, 60_000);
afterAll(() => service.close());

describe("the offline services", () => {
  it("add a family with notes that can be joined and heard", async () => {
    await addSampleFamily(db, supabase);
    const families = await (await fetch(`${service.url}/rest/v1/families?invite_code=eq.${SAMPLE_CODE}`)).json();
    expect(families).toHaveLength(1);
    const notes = await (await fetch(`${service.url}/rest/v1/notes?select=audio_path,status`)).json();
    expect(notes.length).toBeGreaterThanOrEqual(3);
    for (const note of notes) expect(supabase.files.has(`ghar-audio/${note.audio_path}`)).toBe(true);
  });

  it("send audio in pieces, as phones ask for it", async () => {
    supabase.files.set("ghar-audio/a.mp3", { bytes: new Uint8Array([1, 2, 3, 4, 5]), contentType: "audio/mpeg" });
    const signed = await (await fetch(`${service.url}/storage/v1/object/sign/ghar-audio`, {
      method: "POST", body: JSON.stringify({ paths: ["a.mp3"], expiresIn: 60 }),
    })).json();
    const response = await fetch(`${service.url}/storage/v1${signed[0].signedURL}`, { headers: { range: "bytes=1-3" } });
    expect(response.status).toBe(206);
    expect(response.headers.get("content-range")).toBe("bytes 1-3/5");
    expect([...new Uint8Array(await response.arrayBuffer())]).toEqual([2, 3, 4]);
  });

  it("answer a question about a story, and say so when there is none", async () => {
    const sarvam = createFakeSarvam();
    const ask = async (question: string) => {
      const response = await sarvam.handle(new Request("https://api.sarvam.ai/v2/chat/completions", {
        method: "POST", headers: { "api-subscription-key": "x", "content-type": "application/json" },
        body: JSON.stringify({
          response_format: { json_schema: { name: "family_story" } },
          messages: [{ role: "user", content: JSON.stringify({
            question, members: [{ id: "m1", name: "Asha" }],
            notes: [{ id: "n1", told_by: "Asha", text: "Today I made mango pickle." }],
          }) }],
        }),
      }));
      return JSON.parse((await response.json()).choices[0].message.content);
    };
    expect(await ask("Who made the mango pickle?")).toMatchObject({ found: true, note_ids: ["n1"] });
    expect(await ask("Where was the wedding?")).toMatchObject({ found: false, ask_member_id: "m1" });
  });
});
