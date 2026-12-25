import { describe, expect, it } from "vitest";
import { LANGUAGES } from "@/lib/contract";
import { agentLanguageName, codeForLanguageName, languageOfText } from "@/lib/phone/languages";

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

describe("the language a question was typed in", () => {
  it.each([
    ["What did you cook today?", "ta-IN", "en-IN"],
    ["आज आपने क्या बनाया?", "en-IN", "hi-IN"],
    ["आज तुम्ही काय केले?", "mr-IN", "mr-IN"],
    ["இன்று என்ன சமைத்தீர்கள்?", "hi-IN", "ta-IN"],
    ["ఈ రోజు ఏం వండారు?", "en-IN", "te-IN"],
    ["ಇಂದು ಏನು ಅಡುಗೆ ಮಾಡಿದಿರಿ?", "en-IN", "kn-IN"],
    ["আজ কী রান্না করলেন?", "en-IN", "bn-IN"],
    ["આજે તમે શું બનાવ્યું?", "en-IN", "gu-IN"],
    ["ਅੱਜ ਤੁਸੀਂ ਕੀ ਬਣਾਇਆ?", "en-IN", "pa-IN"],
    ["2026 ??", "kn-IN", "kn-IN"],
  ] as const)("reads %s from its letters", (text, writer, expected) => {
    expect(languageOfText(text, writer)).toBe(expected);
  });
});
