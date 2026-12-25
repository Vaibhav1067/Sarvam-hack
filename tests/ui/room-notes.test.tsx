// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { NoteList } from "@/components/room/NoteList";
import type { Note } from "@/lib/contract";
import { mockFamily, mockNotes } from "@/lib/mocks";

afterEach(cleanup);

const { members } = mockFamily.family;
const now = Date.parse("2026-12-25T10:00:00.000Z");
const fromDadi = mockNotes.notes[0]!;
const letter: Note = { ...fromDadi, source: "letter", durationMs: 0 };
const show = (note: Note) =>
  render(<NoteList notes={[note]} members={members} me={mockFamily.me} now={now} onChanged={() => {}} />);

describe("a note read from a letter", () => {
  it("says so, and has no length", () => {
    const { container } = show(letter);
    expect(screen.getByText(/From a letter\./)).toBeTruthy();
    expect(container.textContent).not.toMatch(/\d sec/);
  });

  it("can be deleted only by the person who added it", () => {
    show(letter);
    expect(screen.queryByRole("button", { name: /^Delete/ })).toBeNull();
    cleanup();
    show({ ...letter, memberId: mockFamily.me.id });
    expect(screen.getByRole("button", { name: /^Delete/ })).toBeTruthy();
  });

  it("from a phone call can be deleted by anyone, because the speaker cannot sign in", () => {
    show({ ...letter, source: "phone" });
    expect(screen.getByRole("button", { name: /^Delete/ })).toBeTruthy();
  });

  it("is being read, not written down", () => {
    show({ ...letter, status: "transcribing", transcript: null });
    expect(screen.getByText(/Being read/)).toBeTruthy();
  });

  it("has no recording to try again with", () => {
    show({ ...letter, status: "failed", error: "The photo was too blurred to read." });
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });
});

describe("someone else's recording", () => {
  it("shows their words and cannot be deleted", () => {
    show(fromDadi);
    expect(screen.getByText(fromDadi.transcript!)).toBeTruthy();
    expect(screen.queryByRole("button", { name: /^Delete/ })).toBeNull();
  });
});
