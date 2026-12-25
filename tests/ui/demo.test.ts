import { describe, expect, it, vi } from "vitest";
import { loadDemo } from "@/lib/ui/demo";
import { mockEpisode } from "@/lib/mocks";

const serve = (body: string, status = 200) => vi.stubGlobal("fetch", vi.fn(async () => new Response(body, { status })));

describe("the demo episode", () => {
  it("reads one episode for each language from the published file", async () => {
    serve(JSON.stringify({ "ta-IN": mockEpisode("ta-IN") }));
    const demo = await loadDemo();
    expect(Object.keys(demo)).toEqual(["ta-IN"]);
    expect(demo["ta-IN"]?.title).toBe("Pickle, sambar and a mango tree");
  });

  it("falls back to the sample family when the file is missing", async () => {
    serve("Not found", 404);
    expect(Object.keys(await loadDemo())).toEqual(["hi-IN", "ta-IN", "en-IN"]);
  });

  it("falls back when the file does not match the contract", async () => {
    serve(JSON.stringify({ "ta-IN": { episode: {} } }));
    expect(Object.keys(await loadDemo())).toContain("hi-IN");
  });

  it("falls back without a network", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("offline"))));
    expect(Object.keys(await loadDemo())).toContain("en-IN");
  });

  it("gives the reason to call in the listener's own language", () => {
    const reasons = (["hi-IN", "ta-IN", "en-IN"] as const).map((language) => mockEpisode(language).episode.call!.reason);
    expect(reasons[0]).toMatch(/\p{Script=Devanagari}/u);
    expect(reasons[1]).toMatch(/\p{Script=Tamil}/u);
    expect(reasons[2]).toBe("Ask her how she makes the mango pickle.");
  });
});
