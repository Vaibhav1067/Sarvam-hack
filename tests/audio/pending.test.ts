import "fake-indexeddb/auto";
import { IDBFactory } from "fake-indexeddb";
import { beforeEach, describe, expect, it, vi } from "vitest";

/** A fresh copy of the module is what a page reload gives: its memory is gone. */
async function load() {
  vi.resetModules();
  return import("@/lib/recorder/pending");
}

const note = () => ({ blob: new Blob(["voice"], { type: "audio/mp4" }), mimeType: "audio/mp4", durationMs: 9_000 });

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
});

describe("pending recording", () => {
  it("is empty to begin with", async () => {
    const { loadPending } = await load();
    expect(await loadPending()).toBeNull();
  });

  it("survives a page reload", async () => {
    await (await load()).savePending(note());
    const found = await (await load()).loadPending();
    expect(found).toMatchObject({ mimeType: "audio/mp4", durationMs: 9_000 });
    expect(found!.blob.type).toBe("audio/mp4");
    expect(await found!.blob.text()).toBe("voice");
  });

  it("keeps only the latest recording", async () => {
    const first = await load();
    await first.savePending(note());
    await first.savePending({ ...note(), durationMs: 4_000 });
    expect((await (await load()).loadPending())!.durationMs).toBe(4_000);
  });

  it("stays cleared when the clear overtakes a save still being written", async () => {
    const first = await load();
    const saving = first.savePending(note());
    const clearing = first.clearPending();
    await Promise.all([saving, clearing]);
    expect(await (await load()).loadPending()).toBeNull();
  });

  it("is gone for good once cleared", async () => {
    const first = await load();
    await first.savePending(note());
    await first.clearPending();
    expect(await first.loadPending()).toBeNull();
    expect(await (await load()).loadPending()).toBeNull();
  });
});

describe("pending recording without a working IndexedDB", () => {
  const throwing = {
    open: () => {
      throw new Error("SecurityError");
    },
  };
  const erroring = {
    open: () => {
      const request = { error: new Error("InvalidStateError"), onerror: null as null | (() => void) };
      queueMicrotask(() => request.onerror?.());
      return request;
    },
  };

  it.each([
    ["is missing", undefined],
    ["throws when opened, as in private mode", throwing],
    ["fails to open", erroring],
  ])("falls back to memory when IndexedDB %s", async (_, fake) => {
    vi.stubGlobal("indexedDB", fake);
    const { savePending, loadPending, clearPending } = await load();
    await expect(savePending(note())).resolves.toBeUndefined();
    expect(await loadPending()).toMatchObject({ durationMs: 9_000 });
    await expect(clearPending()).resolves.toBeUndefined();
    expect(await loadPending()).toBeNull();
  });

  it("returns the newer recording when only the write fails, such as when storage is full", async () => {
    const pending = await load();
    await pending.savePending(note());
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(() => {
      throw new Error("QuotaExceededError");
    });
    await pending.savePending({ ...note(), durationMs: 4_000 });
    expect((await pending.loadPending())!.durationMs).toBe(4_000);
  });
});
