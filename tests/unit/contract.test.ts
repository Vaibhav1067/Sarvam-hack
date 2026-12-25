import { describe, expect, it } from "vitest";
import {
  CreateFamilyRequest, EpisodeResponse, FamilyResponse, LANGUAGES, NotesResponse, PhoneNumber,
} from "@/lib/contract";
import { mockEpisode, mockFamily, mockNotes } from "@/lib/mocks";

describe("contract", () => {
  it("supports the eleven listener languages", () => {
    expect(LANGUAGES).toEqual([
      "hi-IN", "en-IN", "ta-IN", "te-IN", "kn-IN", "mr-IN", "bn-IN", "gu-IN", "pa-IN", "ml-IN", "od-IN",
    ]);
  });

  it("tidies names and rejects empty ones", () => {
    const base = { familyName: " Rao ", member: { name: " Asha ", relation: "Dadi", language: "hi-IN", voiceGender: "female" } };
    const parsed = CreateFamilyRequest.parse(base);
    expect(parsed.familyName).toBe("Rao");
    expect(parsed.member.name).toBe("Asha");
    expect(CreateFamilyRequest.safeParse({ ...base, familyName: "  " }).success).toBe(false);
  });

  it("accepts Indian mobile numbers in common formats and stores one format", () => {
    expect(PhoneNumber.parse("98765 43210")).toBe("+919876543210");
    expect(PhoneNumber.parse("+91 98765-43210")).toBe("+919876543210");
    expect(PhoneNumber.parse("09876543210")).toBe("+919876543210");
    expect(PhoneNumber.safeParse("12345").success).toBe(false);
    expect(PhoneNumber.safeParse("+14155552671").success).toBe(false);
  });
});

describe("mock data", () => {
  it("matches the contract", () => {
    expect(FamilyResponse.parse(mockFamily).family.members).toHaveLength(3);
    expect(NotesResponse.parse(mockNotes).notes).toHaveLength(3);
    expect(EpisodeResponse.parse(mockEpisode("ta-IN")).episode.status).toBe("ready");
  });

  it("plays the real voice in full for a listener who shares the language", () => {
    const dadi = (language: "hi-IN" | "ta-IN") =>
      mockEpisode(language).episode.segments.filter((s) => s.speakerName === "Asha").map((s) => s.kind);
    expect(dadi("hi-IN")).toEqual(["original_voice"]);
    expect(dadi("ta-IN")).toEqual(["original_voice", "translated_voice"]);
  });
});
