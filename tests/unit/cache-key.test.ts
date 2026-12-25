import { describe, expect, it } from "vitest";
import { cacheKey } from "@/lib/sarvam/cache";

const base = {
  product: "speak" as const, scope: "family-1", model: "bulbul:v4-flash",
  settings: { speaker: "a", codec: "mp3" }, input: "Hello",
};

describe("cacheKey", () => {
  it("is a SHA-256 hash that does not contain the input", () => {
    expect(cacheKey(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("is the same for the same call, whatever the order of the settings", () => {
    expect(cacheKey({ ...base, settings: { codec: "mp3", speaker: "a" } })).toBe(cacheKey(base));
  });

  it.each([
    ["product", { product: "translate" as const }],
    ["family", { scope: "family-2" }],
    ["model", { model: "bulbul:v3" }],
    ["settings", { settings: { speaker: "b", codec: "mp3" } }],
    ["input", { input: "Hello!" }],
  ])("changes with the %s", (_, change) => {
    expect(cacheKey({ ...base, ...change })).not.toBe(cacheKey(base));
  });

  it("accepts audio bytes as input", () => {
    const a = cacheKey({ ...base, input: new Uint8Array([1, 2]) });
    expect(a).not.toBe(cacheKey({ ...base, input: new Uint8Array([1, 3]) }));
  });
});
