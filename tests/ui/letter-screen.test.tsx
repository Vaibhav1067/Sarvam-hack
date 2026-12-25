// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LetterScreen } from "@/components/letter/LetterScreen";
import { shrink } from "@/components/letter/shrink";
import { ApiError, checkLetter, getFamily, listNotes, sendLetter } from "@/lib/api";
import type { FamilyResponse, Note } from "@/lib/contract";

vi.mock("@/lib/api", async (original) => ({
  ...(await original<typeof import("@/lib/api")>()),
  checkLetter: vi.fn(), getFamily: vi.fn(), listNotes: vi.fn(), sendLetter: vi.fn(),
}));
vi.mock("@/components/letter/shrink", () => ({ shrink: vi.fn() }));

const note = (change: Partial<Note> = {}): Note => ({
  id: "n1", memberId: "me", source: "letter", durationMs: 0, status: "transcribing", error: null,
  transcript: null, transcriptEn: null, languageCode: null, isNew: true, needsCall: false,
  createdAt: "2026-12-25T10:00:00.000Z", ...change,
});
const read = note({ status: "ready", transcript: "Two mangoes and one spoon of salt.", languageCode: "en-IN" });

const me = { id: "me", language: "ta-IN" };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  URL.createObjectURL = () => "blob:photo";
  URL.revokeObjectURL = () => {};
  vi.mocked(shrink).mockReset().mockResolvedValue(new Blob(["small"], { type: "image/jpeg" }));
  vi.mocked(getFamily).mockReset().mockResolvedValue({ me, family: { members: [me] } } as FamilyResponse);
  vi.mocked(listNotes).mockReset().mockResolvedValue({ notes: [] });
  vi.mocked(sendLetter).mockReset().mockResolvedValue({ note: note() });
  vi.mocked(checkLetter).mockReset().mockResolvedValue({ note: read });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const settle = (work: () => void = () => {}) => act(async () => work());
async function open() {
  render(<StrictMode><LetterScreen /></StrictMode>);
  await settle();
}
const choose = (label: string) => settle(() => {
  const input = screen.getByText(label).querySelector("input")!;
  fireEvent.change(input, { target: { files: [new File(["big"], "page.heic")] } });
});
const tap = (name: string) => settle(() => fireEvent.click(screen.getByRole("button", { name })));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("sharing a letter", () => {
  it("offers the camera and the gallery, and says where the photo goes", async () => {
    await open();
    expect(screen.getByText("Take a photo").querySelector("input")!.getAttribute("capture")).toBe("environment");
    expect(screen.getByText("Choose a photo").querySelector("input")!.hasAttribute("capture")).toBe(false);
    expect(document.body.textContent).toContain("sent to Sarvam");
  });

  it("previews the shrunk photo, sends it, waits, then shows the words that were read", async () => {
    await open();
    await choose("Take a photo");
    expect(screen.getByRole("img").getAttribute("src")).toBe("blob:photo");
    expect(sendLetter).not.toHaveBeenCalled();

    await tap("Read this to the family");
    expect(vi.mocked(sendLetter).mock.calls[0]![0].type).toBe("image/jpeg");
    expect(document.body.textContent).toContain("Reading your letter");

    await wait(3_000);
    expect(screen.getByText(read.transcript!)).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to your family" }).getAttribute("href")).toBe("/room");
    await wait(10_000);
    expect(checkLetter).toHaveBeenCalledTimes(1);
  });

  it("keeps the photo when sending fails", async () => {
    vi.mocked(sendLetter).mockRejectedValueOnce(new ApiError("offline", "You are offline."));
    await open();
    await choose("Choose a photo");
    await tap("Read this to the family");
    expect(screen.getByRole("alert").textContent).toBe("You are offline.");
    await tap("Read this to the family");
    expect(document.body.textContent).toContain("Reading your letter");
  });

  it("says why a letter could not be read, and offers another try", async () => {
    vi.mocked(checkLetter).mockResolvedValue({ note: note({ status: "failed", error: "We could not find any words." }) });
    await open();
    await choose("Choose a photo");
    await tap("Read this to the family");
    await wait(3_000);
    expect(screen.getByRole("alert").textContent).toBe("We could not find any words.");
    await tap("Try another photo");
    expect(screen.getByText("Take a photo")).toBeTruthy();
  });

  it("says so when a photo cannot be opened", async () => {
    vi.mocked(shrink).mockRejectedValue(new Error("no"));
    await open();
    await choose("Choose a photo");
    expect(screen.getByRole("alert").textContent).toMatch(/could not open/);
  });

  it("carries on with a letter that was left behind", async () => {
    vi.mocked(listNotes).mockResolvedValue({ notes: [note()] });
    await open();
    expect(document.body.textContent).toContain("Reading your letter");
    await wait(3_000);
    expect(screen.getByText(read.transcript!)).toBeTruthy();
  });
});
