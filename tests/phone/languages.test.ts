import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/lib/contract";
import { agentLanguageName, codeForLanguageName } from "@/lib/phone/languages";

describe("language names for the voice agent", () => {
  it("knows a name for every language a member can choose, and can turn it back", () => {
    for (const code of LANGUAGES) expect(codeForLanguageName(agentLanguageName(code))).toBe(code);
    expect(agentLanguageName("ta-IN")).toBe("Tamil");
  });

  it("understands other languages the agent can hear", () => {
    expect(codeForLanguageName("Malayalam")).toBe("ml-IN");
    expect(codeForLanguageName("Odia")).toBe("od-IN");
  });

  it("answers null for a name it does not know", () => {
    expect(codeForLanguageName("Klingon")).toBeNull();
    expect(codeForLanguageName(null)).toBeNull();
    expect(codeForLanguageName("toString")).toBeNull();
  });
});
