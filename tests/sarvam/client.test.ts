import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sarvamError } from "../../scripts/offline/fake-sarvam";
import { createWorld, type World } from "../helpers/world";
import { callSarvam, retryDelay } from "@/lib/sarvam/client";
import { SarvamError } from "@/lib/sarvam/errors";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

const translate = (sleep = vi.fn(async () => {})) => ({
  sleep,
  run: () =>
    callSarvam(
      (client, options) =>
        client.text.translate(
          { input: "Hi", source_language_code: "en-IN", target_language_code: "hi-IN", model: "mayura:v1" }, options),
      { sleep },
    ),
});

/** Fails the first calls with these statuses, then answers normally. */
function failWith(...failures: [number, string][]) {
  world.sarvam.override = () => {
    const next = failures.shift();
    return next && sarvamError(...next);
  };
}

describe("callSarvam", () => {
  it("retries 429 and 5xx, waiting longer each time", async () => {
    failWith([429, "rate_limit_exceeded_error"], [503, "model_overloaded"]);
    const { run, sleep } = translate();
    expect((await run()).translated_text).toBe("[hi] Hi");
    expect(world.sarvam.calls).toHaveLength(3);
    const waits = (sleep.mock.calls as unknown as [number][]).map(([ms]) => ms);
    expect(waits).toHaveLength(2);
    expect(waits[1]!).toBeGreaterThan(waits[0]!);
  });

  it("stops after two retries", async () => {
    failWith([500, "x"], [500, "x"], [500, "x"], [500, "x"]);
    await expect(translate().run()).rejects.toMatchObject({ kind: "unavailable" });
    expect(world.sarvam.calls).toHaveLength(3);
  });

  it.each([
    [400, "invalid_request_error", "bad_request"],
    [402, "insufficient_quota_error", "no_credits"],
    [403, "invalid_api_key_error", "auth"],
    [429, "seat_budget_exhausted_error", "no_credits"],
  ])("does not retry %i %s", async (status, code, kind) => {
    failWith([status, code]);
    await expect(translate().run()).rejects.toMatchObject({ name: "SarvamError", kind });
    expect(world.sarvam.calls).toHaveLength(1);
  });

  it("stops with a clear error when the key is missing", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    await expect(translate().run()).rejects.toMatchObject({ kind: "auth" });
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("never puts the key or the text in an error", async () => {
    failWith([400, "invalid_request_error"]);
    const error = await translate().run().catch((e: SarvamError) => e);
    expect(JSON.stringify(error) + String(error)).not.toMatch(/sarvam-for-tests|Hi\b/);
  });
});

describe("retryDelay", () => {
  it("honours Retry-After, within reason", () => {
    expect(retryDelay(0, "3")).toBe(3_000);
    expect(retryDelay(0, "600")).toBeLessThanOrEqual(8_000);
  });
});
