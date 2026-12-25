import { describe, expect, it } from "vitest";
import { cameraProblem, pickVideoType } from "@/components/wishes/camera";
import { keepLinks } from "@/components/wishes/keepLinks";
import type { Wish } from "@/lib/contract";

describe("pickVideoType", () => {
  it("prefers MP4 with sound that every phone can play", () => {
    expect(pickVideoType(() => true)).toBe("video/mp4;codecs=avc1.42E01E,mp4a.40.2");
  });

  it("takes WebM where MP4 cannot be recorded, and leaves it to the browser otherwise", () => {
    expect(pickVideoType((type) => type.startsWith("video/webm"))).toBe("video/webm;codecs=vp8,opus");
    expect(pickVideoType(() => false)).toBeUndefined();
  });
});

describe("cameraProblem", () => {
  it("says what to do in words for the person", () => {
    expect(cameraProblem(new DOMException("x", "NotAllowedError"))).toMatch(/allow/i);
    expect(cameraProblem(new DOMException("x", "NotFoundError"))).toMatch(/no camera/i);
    expect(cameraProblem(new DOMException("x", "NotReadableError"))).toMatch(/another app/i);
    expect(cameraProblem(new Error("boom"))).toMatch(/try again/i);
  });
});

describe("keepLinks", () => {
  const wish = (change: Partial<Wish>): Wish => ({
    id: "w", memberId: "m", status: "dubbing", error: null, originalUrl: "first", dubbedUrl: null,
    createdAt: "2026-12-25T10:00:00.000Z", ...change,
  });

  it("keeps the link a video is already playing from, and takes the new dub", () => {
    const [kept] = keepLinks([wish({})], [wish({ status: "ready", originalUrl: "second", dubbedUrl: "dub" })]);
    expect(kept).toMatchObject({ status: "ready", originalUrl: "first", dubbedUrl: "dub" });
  });

  it("drops wishes that are gone and adds new ones", () => {
    expect(keepLinks([wish({})], [wish({ id: "new" })]).map((w) => w.id)).toEqual(["new"]);
  });
});
