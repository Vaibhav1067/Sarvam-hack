import assert from "node:assert/strict";
import { test } from "node:test";
import { detectVideo, videoDurationMs } from "../src/server/video";

const text = (word: string) => [...Buffer.from(word)];
const four = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];

/** The start of an MP4: its type, then the movie header with units per second and the length in them. */
const mp4 = (scale: number, length: number) =>
  new Uint8Array([...four(16), ...text("ftypisom"), ...four(0), ...four(108), ...text("mvhd"), ...four(0), ...four(0), ...four(0), ...four(scale), ...four(length)]);

/** A WebM as a browser records it: no total length, only clusters with a start time and frames counted from there. */
const OPEN = [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];
const cluster = (start: number, ...frames: number[]) =>
  [0x1f, 0x43, 0xb6, 0x75, ...OPEN, 0xe7, 0x82, start >> 8, start & 255, ...frames.flatMap((at) => [0xa3, 0x85, 0x81, at >> 8, at & 255, 0x80, 0])];
const webm = (...clusters: number[][]) => new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x80, 0x18, 0x53, 0x80, 0x67, ...OPEN, ...clusters.flat()]);

test("the length of an MP4 is read from the file", () => {
  assert.equal(videoDurationMs(mp4(1_000, 14_500)), 14_500);
  assert.equal(videoDurationMs(mp4(600, 9_000)), 15_000);
});

test("the length of a WebM is the time of its last frame", () => {
  assert.equal(videoDurationMs(webm(cluster(0, 0, 40, 80), cluster(12_000, 0, 960))), 12_960);
});

test("a video that does not say its length is not guessed", () => {
  assert.equal(videoDurationMs(mp4(1_000, 0)), null);
  assert.equal(videoDurationMs(mp4(1_000, 9_000).subarray(0, 34)), null, "the file was cut off");
  assert.equal(videoDurationMs(webm()), null);
});

test("a file is judged by its first bytes, not by its name", () => {
  assert.equal(detectVideo(mp4(1, 1))?.contentType, "video/mp4");
  assert.equal(detectVideo(webm())?.contentType, "video/webm");
  assert.equal(detectVideo(new Uint8Array(text("<script>alert(1)</script>"))), null);
  assert.equal(detectVideo(new Uint8Array()), null);
});
