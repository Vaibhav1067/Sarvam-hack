import { describe, expect, it } from "vitest";
import type { Note } from "@/lib/contract";
import { episodeReadiness, recordedThisWeek, splitByWeek } from "@/lib/ui/week";
import { mockFamily, mockNotes } from "@/lib/mocks";

const NOW = Date.parse("2026-12-25T12:00:00.000Z");
const members = mockFamily.family.members;

function note(part: Partial<Note>): Note {
  return { ...mockNotes.notes[0]!, createdAt: "2026-12-24T12:00:00.000Z", ...part };
}

describe("grouping notes by week", () => {
  const recent = note({ id: "a", createdAt: "2026-12-19T12:00:00.000Z" });
  const old = note({ id: "b", createdAt: "2026-12-18T11:59:00.000Z" });

  it("counts the last seven days as this week", () => {
    expect(splitByWeek([recent, old], NOW)).toEqual({ thisWeek: [recent], earlier: [old] });
  });

  it("knows who has recorded this week, ignoring notes that failed", () => {
    const notes = [
      note({ memberId: members[0]!.id }),
      note({ memberId: members[1]!.id, status: "failed" }),
      note({ memberId: members[2]!.id, createdAt: "2026-11-01T00:00:00.000Z" }),
    ];
    expect([...recordedThisWeek(notes, NOW)]).toEqual([members[0]!.id]);
  });
});

describe("whether there is enough for an episode", () => {
  it("is ready with two new notes", () => {
    expect(episodeReadiness([note({}), note({})], members, NOW)).toEqual({
      canMake: true,
      message: "2 new voice notes are ready for the show.",
    });
  });

  it("says only the newest six go in", () => {
    const many = Array.from({ length: 8 }, () => note({}));
    expect(episodeReadiness(many, members, NOW).message).toBe("8 new voice notes are waiting. The newest 6 go into the show.");
  });

  it("does not count notes already used", () => {
    expect(episodeReadiness([note({}), note({ isNew: false })], members, NOW).canMake).toBe(false);
  });

  it("asks for one more and names who has not recorded", () => {
    const result = episodeReadiness([note({ memberId: members[1]!.id })], members, NOW);
    expect(result.message).toBe("You need 1 more voice note. Ask Dadi or Bua to record one.");
  });

  it("asks for two when there is nothing yet", () => {
    const result = episodeReadiness([], [members[1]!], NOW);
    expect(result.message).toBe("You need 2 more voice notes. Ask Grandson to record one.");
  });

  it("says to wait while notes are being written down", () => {
    const result = episodeReadiness([note({}), note({ status: "transcribing" })], members, NOW);
    expect(result).toEqual({ canMake: false, message: "A note is still being written down. This takes a moment." });
  });
});
