import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { fetchTranscript, placeCall, VoiceError } from "@/lib/phone/client";
import { phoneSettings } from "@/lib/phone/config";
import { createWorld, type World } from "../helpers/world";
import { stubPhoneEnv } from "./env";
import { createFakeVoice, said, type FakeVoice } from "./voice";

let world: World;
let voice: FakeVoice;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(async () => {
  await world.reset();
  stubPhoneEnv();
  voice = createFakeVoice(world);
});

const call = {
  toPhone: "+919876543210",
  languageName: "Hindi" as const,
  variables: { member_name: "Asha", question: "आज क्या बनाया?" },
  metadata: { call_id: "call-1", token: "token-1" },
};
const failure = async (promise: Promise<unknown>) => {
  const error = await promise.then(() => null, (e: unknown) => e);
  expect(error).toBeInstanceOf(VoiceError);
  return error as VoiceError;
};

describe("placing a call", () => {
  it("sends the documented request and returns the attempt", async () => {
    await expect(placeCall(phoneSettings()!, call)).resolves.toEqual({ attemptId: "attempt-1" });
    expect(voice.requests).toEqual([{
      method: "POST",
      path: "/api/outbounds/v1/orgs/org-test/workspaces/ws-test/outbounds",
      search: "",
      apiKey: "voice-key-for-tests",
      body: {
        app_config: {
          app_id: "agent-test",
          app_version: 3,
          connection_config: { connection_id: "connection-test", agent_phone_number: "+918000000000" },
          agent_variables: call.variables,
          app_overrides: { initial_language_name: "Hindi" },
        },
        user_config: { user_phone_number: "+919876543210" },
        webhook_config: { url: "https://ghar.test/api/webhooks/sarvam", metadata: call.metadata },
      },
    }]);
  });

  it.each([401, 403, 404, 422, 429])("knows that a %s answer means nobody was rung", async (status) => {
    voice.override = () => Response.json({ detail: "+919876543210 is Asha" }, { status });
    const error = await failure(placeCall(phoneSettings()!, call));
    expect(error).toMatchObject({ outcome: "rejected", status });
    expect(error.message).not.toMatch(/9876543210|Asha|voice-key/);
  });

  it.each([
    ["a server error", () => new Response("boom", { status: 503 })],
    ["a lost connection", () => { throw new TypeError("fetch failed for +919876543210"); }],
    ["an answer without an attempt", () => Response.json({})],
    ["an answer that is not JSON", () => new Response("<html>")],
  ])("does not know whether the phone rang after %s, and never tries again", async (_, override) => {
    voice.override = override;
    const error = await failure(placeCall(phoneSettings()!, call));
    expect(error.outcome).toBe("uncertain");
    expect(error.message).not.toMatch(/9876543210/);
    expect(voice.requests).toHaveLength(1);
  });

  it("gives up after its time limit", async () => {
    voice.override = (_, signal) => new Promise((_resolve, reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    });
    const error = await failure(placeCall(phoneSettings()!, call, 20));
    expect(error.outcome).toBe("uncertain");
    expect(voice.requests).toHaveLength(1);
  });
});

describe("fetching what was said", () => {
  it("asks for the call's transcript with the slash in its id escaped", async () => {
    voice.messages = [said("नमस्ते", "assistant"), said("आज मैंने अचार डाला है")];
    const messages = await fetchTranscript(phoneSettings()!, "20261007/9f1c-test");
    expect(messages.map((m) => [m.role, m.content, m.language_name])).toEqual([
      ["assistant", "नमस्ते", "Hindi"],
      ["user", "आज मैंने अचार डाला है", "Hindi"],
    ]);
    expect(voice.requests).toEqual([expect.objectContaining({
      method: "GET",
      path: "/api/analytics/v1/org-test/ws-test/agent-test/transcripts/20261007%2F9f1c-test",
      apiKey: "voice-key-for-tests",
    })]);
  });

  it("returns nothing for a call Sarvam does not know", async () => {
    await expect(fetchTranscript(phoneSettings()!, "20261007/unknown")).resolves.toEqual([]);
  });

  it("fails plainly when the service does", async () => {
    voice.override = () => new Response("boom", { status: 500 });
    await expect(fetchTranscript(phoneSettings()!, "20261007/9f1c-test")).rejects.toBeInstanceOf(VoiceError);
  });
});
