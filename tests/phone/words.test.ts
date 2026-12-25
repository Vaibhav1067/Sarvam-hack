import { describe, expect, it } from "vitest";
import { saidYes, storyTurns } from "@/lib/phone/words";

describe("a yes from the agent's output variables", () => {
  it.each([true, "true", "True", " TRUE ", "yes", "Yes "])("is %j", (value) => {
    expect(saidYes(value)).toBe(true);
  });

  it.each([false, "false", "no", "", "  ", "y", "true.", "not yes", 1, 0, null, undefined, {}, ["true"]])(
    "is not %j", (value) => {
      expect(saidYes(value)).toBe(false);
    },
  );
});

describe("the words worth keeping", () => {
  const long = "आज मैंने आम का अचार डाला है।";
  const longer = "दादाजी को यह अचार बहुत पसंद था और वे रोज़ खाते थे।";

  it("leaves out short replies", () => {
    expect(storyTurns(["हाँ", long, "ठीक है, बाय", longer])).toEqual([long, longer]);
  });

  it("keeps a turn of exactly five words and drops one of four", () => {
    expect(storyTurns(["one two three four five", "one two three four"])).toEqual(["one two three four five"]);
  });

  it("keeps the longest turn when none is long enough", () => {
    expect(storyTurns(["हाँ", "मैं ठीक हूँ", "बाय"])).toEqual(["मैं ठीक हूँ"]);
  });

  it("ignores empty turns and extra spaces", () => {
    expect(storyTurns(["  ", "  yes  ", ""])).toEqual(["yes"]);
    expect(storyTurns([" ", ""])).toEqual([]);
    expect(storyTurns([])).toEqual([]);
  });
});
