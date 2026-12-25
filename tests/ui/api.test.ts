import { beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@/lib/api";
import { mockFamily, mockNotes } from "@/lib/mocks";

function reply(body: unknown, status = 200) {
  return vi.fn(async (_input: string, _init?: RequestInit) => new Response(JSON.stringify(body), { status }));
}

describe("the API client", () => {
  beforeEach(() => {
    vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "");
  });

  it("returns a response that matches the contract", async () => {
    const fetch = reply(mockFamily);
    vi.stubGlobal("fetch", fetch);
    await expect(api.getFamily()).resolves.toEqual(mockFamily);
    expect(fetch.mock.calls[0]![0]).toBe("/api/families/me");
  });

  it("refuses a response that does not match the contract", async () => {
    vi.stubGlobal("fetch", reply({ me: "someone" }));
    await expect(api.getFamily()).rejects.toMatchObject({ name: "ApiError", code: "server_error" });
  });

  it("passes on the server's code and message", async () => {
    vi.stubGlobal("fetch", reply({ error: { code: "daily_limit", message: "Come back tomorrow." } }, 429));
    await expect(api.listNotes()).rejects.toMatchObject({ code: "daily_limit", message: "Come back tomorrow." });
  });

  it("gives a friendly error when the failure has no readable body", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("<html>bad gateway</html>", { status: 502 })));
    await expect(api.listNotes()).rejects.toMatchObject({ code: "server_error" });
  });

  it("says offline when there is no network", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    await expect(api.listEpisodes()).rejects.toMatchObject({ code: "offline" });
  });

  it("sends JSON for ordinary requests", async () => {
    const fetch = reply(mockFamily);
    vi.stubGlobal("fetch", fetch);
    await api.joinFamily({
      inviteCode: "MANGO-7Q4K",
      member: { name: "Ravi", relation: "Appa", language: "ta-IN", voiceGender: "male" },
    });
    const [path, init] = fetch.mock.calls[0]!;
    expect(path).toBe("/api/families/join");
    expect(init?.method).toBe("POST");
    expect(JSON.parse(String(init?.body))).toMatchObject({ inviteCode: "MANGO-7Q4K" });
  });

  it("sends a note as form data with a whole number of milliseconds", async () => {
    const fetch = reply({ note: mockNotes.notes[0] });
    vi.stubGlobal("fetch", fetch);
    await api.sendNote({ blob: new Blob(["x"], { type: "audio/mp4" }), mimeType: "audio/mp4", durationMs: 4200.7 });
    const body = fetch.mock.calls[0]![1]?.body as FormData;
    expect(body.get("durationMs")).toBe("4201");
    expect((body.get("audio") as File).name).toBe("note.m4a");
  });

  it("asks for an episode in the listener's language", async () => {
    const fetch = reply({ error: { code: "not_found", message: "Gone." } }, 404);
    vi.stubGlobal("fetch", fetch);
    await expect(api.getEpisode("abc", "ta-IN")).rejects.toMatchObject({ code: "not_found" });
    expect(fetch.mock.calls[0]![0]).toBe("/api/episodes/abc?language=ta-IN");
  });

  it("uses the sample family without the network when mocks are on", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "true");
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const family = await api.getFamily();
    expect(family.family.name).toBe(mockFamily.family.name);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("moves a sample episode forward until it is ready", async () => {
    vi.stubEnv("NEXT_PUBLIC_USE_MOCKS", "true");
    let { progress } = await api.createEpisode();
    for (let step = 0; step < 20 && progress.status !== "ready"; step++) {
      ({ progress } = await api.advanceEpisode(progress.id, { language: "ta-IN" }));
    }
    expect(progress.status).toBe("ready");
    expect(progress.readyLanguages).toContain("ta-IN");
  }, 20_000);
});
