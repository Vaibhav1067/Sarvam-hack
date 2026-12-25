import { describe, expect, it, vi } from "vitest";
import { announcement, sendKeeping } from "@/lib/ui/recording";

const recording = { blob: new Blob(["x"]), mimeType: "audio/webm", durationMs: 5000 };

function store(order: string[]) {
  return {
    save: vi.fn(async () => void order.push("save")),
    clear: vi.fn(async () => void order.push("clear")),
  };
}

describe("sending a recording", () => {
  it("keeps it before uploading and clears it only afterwards", async () => {
    const order: string[] = [];
    await sendKeeping(recording, async () => void order.push("upload"), store(order));
    expect(order).toEqual(["save", "upload", "clear"]);
  });

  it("leaves it kept when the upload fails", async () => {
    const order: string[] = [];
    const kept = store(order);
    await expect(sendKeeping(recording, () => Promise.reject(new Error("no network")), kept)).rejects.toThrow(
      "no network",
    );
    expect(kept.clear).not.toHaveBeenCalled();
  });

  it("still uploads when the phone cannot keep a copy", async () => {
    const upload = vi.fn(async () => {});
    await sendKeeping(recording, upload, {
      save: () => Promise.reject(new Error("storage full")),
      clear: async () => {},
    });
    expect(upload).toHaveBeenCalledOnce();
  });
});

describe("what a screen reader hears while recording", () => {
  it("speaks at the start and near the end, not every second", () => {
    const heard = new Set(Array.from({ length: 280 }, (_, i) => announcement("recording", 28_000 - i * 100)));
    expect([...heard]).toEqual([
      "Recording. You have 28 seconds.",
      "20 seconds left.",
      "10 seconds left.",
      "5 seconds left.",
    ]);
  });

  it("says when the recording is over", () => {
    expect(announcement("review", 0)).toBe("Recording finished. Listen back, or send it.");
    expect(announcement("idle", 28_000)).toBe("");
  });
});
