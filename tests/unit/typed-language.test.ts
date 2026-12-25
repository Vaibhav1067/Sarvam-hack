import { describe, expect, it } from "vitest";
import { languageOfText } from "@/lib/typedLanguage";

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
    ["ഇന്ന് എന്താണ് പാചകം ചെയ്തത്?", "en-IN", "ml-IN"],
    ["ଆଜି କଣ ରାନ୍ଧିଲେ?", "en-IN", "od-IN"],
    ["2026 ??", "kn-IN", "kn-IN"],
  ] as const)("reads %s from its letters", (text, writer, expected) => {
    expect(languageOfText(text, writer)).toBe(expected);
  });
});
