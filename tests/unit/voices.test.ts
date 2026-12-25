import { describe, expect, it } from "vitest";
import { SarvamAI } from "sarvamai";
import { LANGUAGES } from "@/lib/contract";
import { hostVoice, memberVoice, missingVoices } from "@/lib/sarvam/voices";

// Listed on the Voices docs page, but newer than the ids in the installed SDK (Dec 2026).
const DOCS_ONLY = [
  "meenakshi_ta_narration", "sravani_te_companion", "charan_te_companion", "prajwal_kn_narration",
  "nimisha_ml_companion", "anagha_ml_companion", "midhun_ml_companion",
  "barsha_or_stories", "ipsita_or_customer", "niranjan_or_companion",
];
const known = new Set<string>([...Object.values(SarvamAI.TextToSpeechSpeaker), ...DOCS_ONLY]);

describe("voices", () => {
  it.each(LANGUAGES)("has real voices for %s", (language) => {
    for (const voice of [hostVoice(language), memberVoice(language, "female"), memberVoice(language, "male")]) {
      expect(known, voice).toContain(voice);
    }
  });

  it.each(LANGUAGES)("never lets the host in %s sound like a family member", (language) => {
    expect(hostVoice(language)).not.toBe(memberVoice(language, "female"));
    expect(hostVoice(language)).not.toBe(memberVoice(language, "male"));
  });

  it("is honest about the voice that does not exist", () => {
    expect(missingVoices()).toEqual([{ language: "pa-IN", gender: "female" }]);
  });
});
