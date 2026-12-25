// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DictateButton } from "@/components/DictateButton";
import { ApiError, dictate } from "@/lib/api";
import { domError, fakeClock, installMicrophone, mic } from "../audio/fakes/microphone";

vi.mock("@/lib/api", async (original) => ({ ...(await original<typeof import("@/lib/api")>()), dictate: vi.fn() }));

beforeEach(() => {
  fakeClock();
  installMicrophone({ onLine: true });
  URL.createObjectURL = () => "blob:1";
  URL.revokeObjectURL = () => {};
  vi.mocked(dictate).mockReset().mockResolvedValue({ text: "How is the pickle made?", languageCode: "en-IN" });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const show = () => {
  const onText = vi.fn();
  render(<StrictMode><DictateButton onText={onText} /></StrictMode>);
  return onText;
};
const tap = (name: RegExp) => act(async () => {
  fireEvent.click(screen.getByRole("button", { name }));
  await vi.advanceTimersByTimeAsync(0);
});
async function say(ms = 3_000) {
  await tap(/speak/i);
  await act(() => vi.advanceTimersByTimeAsync(ms));
  await tap(/stop/i);
}

describe("speaking instead of typing", () => {
  it("records between two taps and hands over the words", async () => {
    const onText = show();
    await say();
    expect(onText).toHaveBeenCalledExactlyOnceWith("How is the pickle made?");
    expect(dictate).toHaveBeenCalledTimes(1);
    expect(mic.released()).toBe(true);
    expect(screen.getByRole("button", { name: /speak/i })).toHaveProperty("disabled", false);
  });

  it("never sends the form it sits in", () => {
    show();
    expect(screen.getByRole("button").getAttribute("type")).toBe("button");
  });

  it("says so when nothing was heard", async () => {
    vi.mocked(dictate).mockResolvedValue({ text: "", languageCode: null });
    const onText = show();
    await say();
    expect(onText).not.toHaveBeenCalled();
    expect(screen.getByRole("alert").textContent).toMatch(/did not hear/i);
  });

  it("shows the server's message and lets the person try again", async () => {
    vi.mocked(dictate).mockRejectedValueOnce(new ApiError("rate_limited", "Please type instead."));
    const onText = show();
    await say();
    expect(screen.getByRole("alert").textContent).toBe("Please type instead.");
    await say();
    expect(onText).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("explains a blocked microphone", async () => {
    mic.getUserMedia.mockRejectedValue(domError("NotAllowedError"));
    show();
    await tap(/speak/i);
    expect(screen.getByRole("alert").textContent).toMatch(/blocked/i);
  });

  it("does not record when offline", async () => {
    installMicrophone({ onLine: false });
    show();
    await tap(/speak/i);
    expect(screen.getByRole("alert").textContent).toMatch(/offline/i);
    expect(mic.getUserMedia).not.toHaveBeenCalled();
  });

  it("asks for a little more after an accidental tap", async () => {
    show();
    await say(300);
    expect(screen.getByRole("alert").textContent).toMatch(/short/i);
    expect(dictate).not.toHaveBeenCalled();
  });
});
