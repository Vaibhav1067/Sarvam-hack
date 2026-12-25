import { describe, expect, it } from "vitest";
import { pickMimeType } from "@/lib/recorder/mime";

const supporting = (...types: string[]) => (type: string) => types.includes(type);

describe("pickMimeType", () => {
  it("prefers AAC in MP4, which every phone in the family can play", () => {
    expect(pickMimeType(() => true)).toBe("audio/mp4;codecs=mp4a.40.2");
  });

  it.each([
    [["audio/mp4;codecs=mp4a.40.2", "audio/webm;codecs=opus"], "audio/mp4;codecs=mp4a.40.2"],
    [["audio/webm;codecs=opus", "audio/webm", "audio/mp4"], "audio/webm;codecs=opus"],
    [["audio/webm", "audio/mp4"], "audio/webm"],
    [["audio/mp4", "audio/ogg;codecs=opus"], "audio/mp4"],
    [["audio/ogg;codecs=opus"], "audio/ogg;codecs=opus"],
  ])("picks from %j", (supported, expected) => {
    expect(pickMimeType(supporting(...supported))).toBe(expected);
  });

  it("leaves the choice to the browser when nothing in the list is supported", () => {
    expect(pickMimeType(() => false)).toBeUndefined();
  });
});
