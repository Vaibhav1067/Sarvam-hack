import { describe, expect, it } from "vitest";
import { detectVideo, videoDurationMs } from "@/lib/video/detect";
import { mp4, webm } from "../helpers/video";

describe("detectVideo", () => {
  it("reads the type from the first bytes", () => {
    expect(detectVideo(webm())).toEqual({ contentType: "video/webm", extension: "webm" });
    expect(detectVideo(mp4())).toEqual({ contentType: "video/mp4", extension: "mp4" });
  });

  it("does not take a renamed text file for a video", () => {
    expect(detectVideo(new TextEncoder().encode("<html>not a video</html>"))).toBeNull();
    expect(detectVideo(new Uint8Array())).toBeNull();
  });
});

describe("videoDurationMs", () => {
  it("reads the last frame of a WebM, which browsers write without a length", () => {
    expect(videoDurationMs(webm(12_000))).toBe(12_000);
    expect(videoDurationMs(webm(90_000))).toBe(90_000);
  });

  it("reads the movie header of an MP4", () => {
    expect(videoDurationMs(mp4(8_000))).toBe(8_000);
  });

  it("says nothing when the file does not say", () => {
    expect(videoDurationMs(mp4(0))).toBeNull();
    expect(videoDurationMs(webm().subarray(0, 12))).toBeNull();
    expect(videoDurationMs(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
