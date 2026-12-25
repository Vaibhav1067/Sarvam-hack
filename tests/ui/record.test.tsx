// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordScreen } from "@/components/record/RecordScreen";
import { mockFamily, mockNotes } from "@/lib/mocks";
import type { Recorder } from "@/lib/recorder/types";
import { prompts } from "@/lib/ui/recording";

const recorder = vi.hoisted(() => ({ now: null as unknown }));
vi.mock("@/lib/recorder/useRecorder", () => ({ useRecorder: () => recorder.now }));
vi.mock("@/lib/recorder/pending", () => ({
  loadPending: async () => null,
  savePending: async () => {},
  clearPending: async () => {},
}));
vi.mock("@/lib/api", async (original) => ({
  ...(await original<typeof import("@/lib/api")>()),
  getFamily: async () => mockFamily,
  listNotes: async () => mockNotes,
  sendNote: async () => ({}),
}));

const idle: Recorder = {
  state: "idle", error: null, elapsedMs: 0, remainingMs: 28_000, recording: null, getLevel: () => 0,
  start: async () => {}, stop: () => {}, discard: () => {}, restore: () => {},
};
const review: Recorder = {
  ...idle, state: "review",
  recording: { blob: new Blob(["x"]), mimeType: "audio/mp4", durationMs: 12_000, url: "blob:note" },
};

/** The signed in member is Kavin, the second to join, so their colour is green. */
const button = async (name: string) => screen.findByRole("button", { name });

beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
  recorder.now = idle;
});
afterEach(cleanup);

describe("the record screen", () => {
  it("asks the question as its headline and names who will hear the answer", async () => {
    render(<RecordScreen />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(prompts[0]);
    expect(await screen.findByText("Asha and Meera will hear it.")).toBeTruthy();
  });

  it("makes the record button the person's own circle, never red or yellow", async () => {
    render(<RecordScreen />);
    await screen.findByText("Asha and Meera will hear it.");
    const record = await button("Record");
    expect(record.className).toContain("bg-orange");
    expect(record.className).toContain("text-ink");
    expect(record.className).not.toMatch(/bg-problem|bg-yours/);
  });

  it("says how long is left while recording", async () => {
    recorder.now = { ...idle, state: "recording", elapsedMs: 5_000, remainingMs: 23_000 };
    render(<RecordScreen />);
    expect((await button("Stop")).textContent).toBe("Stop");
    expect(screen.getByText("23")).toBeTruthy();
    expect(screen.getByText("seconds left")).toBeTruthy();
  });

  it("turns the same circle into the way to listen back", async () => {
    recorder.now = review;
    render(<RecordScreen />);
    const listen = await button("Listen back");
    await waitFor(() => expect(listen.className).toContain("bg-orange"));
    expect(await button("Send to the family")).toBeTruthy();
    expect(await button("Record again")).toBeTruthy();
  });

  it("shows the circle joining the family once it is sent, and says so aloud", async () => {
    recorder.now = review;
    const { container } = render(<RecordScreen />);
    fireEvent.click(await button("Send to the family"));
    recorder.now = idle;
    expect(await screen.findByRole("heading", { name: "Sent to your family" })).toBeTruthy();
    expect(container.querySelector("[aria-live]")!.textContent).toContain("Sent to your family");
    expect(container.querySelectorAll("[data-joined] > *")).toHaveLength(3);
    expect(await button("Record another")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to your family" })).toBeTruthy();
  });
});
