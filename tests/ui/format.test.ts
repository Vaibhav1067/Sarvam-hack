import { describe, expect, it } from "vitest";
import { seconds } from "@/lib/ui/format";

describe("the length of a note", () => {
  it("is written so that nobody takes it for a time of day", () => {
    expect(seconds(8_400)).toBe("8 sec");
    expect(seconds(27_900)).toBe("28 sec");
  });

  it("is never nothing", () => expect(seconds(0)).toBe("1 sec"));
});
