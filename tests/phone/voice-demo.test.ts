import { readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { BrowserAudioInterface, ConversationAgent, InteractionType } from "@sarvam/voice-agents-sdk/browser";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import * as proxy from "@/app/api/voice-demo/orgs/[orgId]/workspaces/[workspaceId]/apps/[appId]/url/route";
import { call } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";
import { PHONE_ENV, stubPhoneEnv } from "./env";
import { createFakeVoice, type FakeVoice } from "./voice";

let world: World;
let voice: FakeVoice;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  // The demo needs neither the switch nor a phone number.
  stubPhoneEnv({ PHONE_AGENT_ENABLED: "", SARVAM_PHONE_NUMBER: "", SARVAM_CONNECTION_ID: "" });
  voice = createFakeVoice(world);
});

const OURS = { orgId: "org-test", workspaceId: "ws-test", appId: "agent-test" };
const fetchUrl = (params = OURS, query = "?interaction_type=call", ip?: string) =>
  call(proxy.GET, {
    ip, url: `https://ghar.test/api/voice-demo/orgs/${params.orgId}/workspaces/${params.workspaceId}/apps/${params.appId}/url${query}`,
  }, params);

describe("the browser demo's way to Sarvam", () => {
  it("serves exactly what the SDK asks for, and nothing of the key", async () => {
    const answers: { path: string; status: number; body: string }[] = [];
    const network = globalThis.fetch;
    vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
      if (typeof input !== "string" || !input.startsWith("/api/voice-demo/")) return network(input, init);
      // What Next.js would do with this path.
      const url = new URL(input, "https://ghar.test");
      const params = url.pathname.match(/^\/api\/voice-demo\/orgs\/([^/]+)\/workspaces\/([^/]+)\/apps\/([^/]+)\/url$/);
      const [, orgId = "", workspaceId = "", appId = ""] = params ?? [];
      const response = await call(proxy.GET, { url: url.href }, { orgId, workspaceId, appId });
      answers.push({ path: url.pathname + url.search, status: response.status, body: await response.clone().text() });
      // Stop before the SDK opens a socket.
      return new Response("", { status: 500 });
    });
    const agent = new ConversationAgent({
      apiKey: "",
      baseUrl: "/api/voice-demo/",
      config: {
        org_id: "org-test", workspace_id: "ws-test", app_id: "agent-test",
        user_identifier: "demo", user_identifier_type: "custom", interaction_type: InteractionType.CALL,
        input_sample_rate: 16000, output_sample_rate: 16000,
      },
      audioInterface: new BrowserAudioInterface(),
    });
    await expect(agent.start()).rejects.toThrow();
    expect(answers).toHaveLength(1);
    expect(answers[0]).toMatchObject({
      path: "/api/voice-demo/orgs/org-test/workspaces/ws-test/apps/agent-test/url?interaction_type=call", status: 200,
    });
  });

  it("adds the key on the server and returns only the signed address", async () => {
    const response = await fetchUrl(OURS, "?interaction_type=call&version=99&extra=1");
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toEqual({ url: "wss://apps.sarvam.ai/ws/signed-for-tests", reference_id: "reference-test" });
    expect(voice.requests).toEqual([expect.objectContaining({
      method: "GET",
      path: "/api/app-runtime/orgs/org-test/workspaces/ws-test/apps/agent-test/url",
      // Our version, not one the browser chose.
      search: "?interaction_type=call&version=3",
      apiKey: PHONE_ENV.SARVAM_VOICE_AGENT_API_KEY,
    })]);
  });

  it.each([
    ["another organisation", { ...OURS, orgId: "other" }, "?interaction_type=call"],
    ["another workspace", { ...OURS, workspaceId: "other" }, "?interaction_type=call"],
    ["another agent", { ...OURS, appId: "other" }, "?interaction_type=call"],
    ["a chat session", OURS, "?interaction_type=chat"],
    ["no interaction type", OURS, ""],
  ])("refuses %s without asking Sarvam", async (_, params, query) => {
    expect((await fetchUrl(params, query)).status).toBe(404);
    expect(voice.requests).toEqual([]);
  });

  it("has no other path, and only answers GET", () => {
    const root = join(process.cwd(), "src", "app", "api", "voice-demo");
    const files = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => relative(root, join(entry.parentPath, entry.name)).replaceAll("\\", "/"));
    expect(files).toEqual(["orgs/[orgId]/workspaces/[workspaceId]/apps/[appId]/url/route.ts"]);
    expect(Object.keys(proxy).filter((name) => /^[A-Z]+$/.test(name))).toEqual(["GET"]);
  });

  it("says kindly that it is not set up", async () => {
    vi.stubEnv("SARVAM_VOICE_AGENT_API_KEY", "");
    const response = await fetchUrl();
    expect(response.status).toBe(503);
    expect((await response.json()).error.message).toMatch(/not set up/);
    expect(voice.requests).toEqual([]);
  });

  it("does not pass on what Sarvam says when it fails", async () => {
    voice.override = () => new Response(`bad key ${PHONE_ENV.SARVAM_VOICE_AGENT_API_KEY}`, { status: 401 });
    const response = await fetchUrl();
    expect(response.status).toBe(503);
    expect(await response.text()).not.toContain(PHONE_ENV.SARVAM_VOICE_AGENT_API_KEY);
  });

  it("limits one address to 5 tries a day", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) statuses.push((await fetchUrl(OURS, "?interaction_type=call", "203.0.113.5")).status);
    expect(statuses).toEqual([200, 200, 200, 200, 200, 429]);
  });

  it("limits the whole app to 100 a day", async () => {
    let last = 0;
    for (let i = 0; i < 101; i++) last = (await fetchUrl(OURS, "?interaction_type=call", `198.18.0.${i}`)).status;
    expect(last).toBe(429);
    expect(voice.requests).toHaveLength(100);
  }, 30_000);
});
