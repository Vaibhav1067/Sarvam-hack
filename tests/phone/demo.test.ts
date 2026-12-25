import { describe, expect, it } from "vitest";
import {
  addLine, callStatus, closeLateMicrophone, DEMO_LANGUAGES, demoVariables, microphoneProblem, startProblem,
} from "@/lib/phone/demo";

describe("the browser demo's words", () => {
  it("sends only invented names to the agent", () => {
    expect(demoVariables("Hindi")).toEqual({
      member_name: "Asha", family_name: "Sharma", caller_name: "Kavin",
      question: "इस हफ़्ते किस बात ने आपको ख़ुश किया?", language: "Hindi",
    });
    for (const { name } of DEMO_LANGUAGES) expect(demoVariables(name).question).toMatch(/\?$/);
  });

  it("says who is speaking", () => {
    expect(callStatus("connecting", false)).toMatch(/Connecting/);
    expect(callStatus("speaking", false)).toBe("The agent is speaking");
    expect(callStatus("listening", false)).toBe("Your turn. The agent is listening");
    expect(callStatus("listening", true)).toMatch(/muted/);
    expect(callStatus("speaking", true)).toBe("The agent is speaking");
  });

  it("builds a transcript of both sides", () => {
    const lines = addLine(addLine([], { role: "bot", content: "नमस्ते" }), { role: "user", content: " हाँ " });
    expect(lines).toEqual([{ who: "Agent", text: "नमस्ते" }, { who: "You", text: "हाँ" }]);
    expect(addLine(lines, { role: "user", content: "  " })).toBe(lines);
  });

  it.each([
    ["NotAllowedError", /allow the microphone/i],
    ["NotFoundError", /no microphone/i],
    ["NotReadableError", /another app/i],
    ["SomethingElse", /https/],
  ])("explains a %s from the microphone", (name, message) => {
    expect(microphoneProblem(Object.assign(new Error("x"), { name }))).toMatch(message);
  });

  it("shows our own sentence when the server refused to start", () => {
    const refused = new Error(
      'Rate limit exceeded. {"error":{"code":"rate_limited","message":"You have tried the demo call a few times. Please come back tomorrow."}}',
    );
    expect(startProblem(refused)).toBe("You have tried the demo call a few times. Please come back tomorrow.");
  });

  it("never shows a technical message", () => {
    expect(startProblem(new TypeError("Failed to fetch"))).toMatch(/could not start/);
    expect(startProblem("boom")).toMatch(/could not start/);
    expect(startProblem(new Error('{"message": oops'))).toMatch(/could not start/);
  });
});

describe("ending a call while the microphone is still opening", () => {
  /** Like the SDK's audio: stop only frees what start has opened by then. */
  function fakeAudio(fails = false) {
    let finishOpening = () => {};
    const audio = {
      isOn: false,
      async start() {
        await new Promise<void>((done) => { finishOpening = done; });
        audio.isOn = true;
        if (fails) throw new TypeError("the audio context is gone");
      },
      async stop() { audio.isOn = false; },
    };
    return { audio, finish: () => finishOpening() };
  }

  it.each([false, true])("switches it off again (the SDK then fails: %s)", async (fails) => {
    const { audio, finish } = fakeAudio(fails);
    const safe = closeLateMicrophone(audio);
    const starting = safe.start().catch(() => {});
    await safe.stop();
    finish();
    await starting;
    expect(audio.isOn).toBe(false);
  });

  it("leaves it on during a call, and passes a failure on", async () => {
    const working = fakeAudio();
    const starting = closeLateMicrophone(working.audio).start();
    working.finish();
    await starting;
    expect(working.audio.isOn).toBe(true);

    const broken = fakeAudio(true);
    const failing = closeLateMicrophone(broken.audio).start();
    broken.finish();
    await expect(failing).rejects.toThrow(/audio context/);
  });
});
