import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/health/route";
import { createWorld, type World } from "../helpers/world";
import { stubPhoneEnv } from "../phone/env";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

describe("GET /api/health", () => {
  it("is well when everything needed is set, without spending credits", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      ok: true, checks: { database: true, sarvamKey: true, session: true, appUrl: true }, phoneAgent: "off", videoWishes: "off",
    });
    expect(world.sarvam.calls).toHaveLength(0);
  });

  it("names what is missing and never shows a value", async () => {
    vi.stubEnv("SARVAM_API_KEY", "");
    vi.stubEnv("SESSION_SECRET", "short-secret");
    const response = await GET();
    expect(response.status).toBe(503);
    const text = await response.text();
    expect(JSON.parse(text).checks).toMatchObject({ sarvamKey: false, session: false, database: true });
    expect(text).not.toMatch(/short-secret|service-role/);
  });

  it("says whether the phone agent could really call", async () => {
    const phoneAgent = async () => (await (await GET()).json()).phoneAgent;
    stubPhoneEnv();
    expect(await phoneAgent()).toBe("ready");
    // A secret that could be guessed counts as none, so no call would go out.
    stubPhoneEnv({ SARVAM_WEBHOOK_SECRET: "short" });
    expect(await phoneAgent()).toBe("incomplete");
  });

  it("says whether video wishes could really be dubbed", async () => {
    const videoWishes = async () => (await (await GET()).json()).videoWishes;
    vi.stubEnv("VIDEO_WISHES_ENABLED", "true");
    vi.stubEnv("DUB_VOICE_FEMALE", "test-female");
    vi.stubEnv("DUB_VOICE_MALE", "test-male");
    expect(await videoWishes()).toBe("ready");
    vi.stubEnv("DUB_VOICE_MALE", "");
    expect(await videoWishes()).toBe("incomplete");
  });

  it("notices when the database cannot be reached", async () => {
    vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
    expect((await (await GET()).json()).checks.database).toBe(false);
  });
});
