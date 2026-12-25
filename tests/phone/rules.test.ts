import { describe, expect, it } from "vitest";
import { REFUSALS, refusalFor, type CallFacts } from "@/lib/phone/rules";

const asha = { familyId: "rao", phone: "+919876543210", consentAt: "2026-12-01T10:00:00Z" };

/** A call that is allowed. Each test changes one thing. */
const facts = (change: Partial<CallFacts> = {}): CallFacts => ({
  enabled: true,
  familyId: "rao",
  member: asha,
  allowlist: "+919876543210",
  now: new Date("2026-12-25T11:00:00+05:30"),
  ...change,
});

describe("who may be called", () => {
  it("allows a member of the family who has a number and agreed", () => {
    expect(refusalFor(facts())).toBeNull();
  });

  it.each([
    ["the feature is off", facts({ enabled: false }), "switched_off"],
    ["there is no such member", facts({ member: null }), "not_in_family"],
    ["the member is in another family", facts({ member: { ...asha, familyId: "iyer" } }), "not_in_family"],
    ["there is no number", facts({ member: { ...asha, phone: null } }), "no_phone"],
    ["they never agreed to be called", facts({ member: { ...asha, consentAt: null } }), "no_consent"],
  ])("refuses when %s", (_, input, expected) => {
    expect(refusalFor(input)).toBe(expected);
  });

  it.each([
    ["no list at all", undefined],
    ["an empty list", ""],
    ["a list of other numbers", "+919812345678, +919898989898"],
  ])("refuses every number with %s", (_, allowlist) => {
    expect(refusalFor(facts({ allowlist }))).toBe("not_allowed");
  });

  it("finds the number in a list written with spaces", () => {
    expect(refusalFor(facts({ allowlist: "+919812345678, +91 98765 43210" }))).toBeNull();
  });

  it.each([
    ["08:59", "quiet_hours"],
    ["09:00", null],
    ["19:59", null],
    ["20:00", "quiet_hours"],
    ["23:30", "quiet_hours"],
    ["00:15", "quiet_hours"],
  ])("at %s in India answers %s", (time, expected) => {
    expect(refusalFor(facts({ now: new Date(`2026-12-25T${time}:00+05:30`) }))).toBe(expected);
  });

  it("gives every refusal its own sentence that says what to do", () => {
    const messages = Object.values(REFUSALS).map((r) => r.message);
    expect(new Set(messages).size).toBe(messages.length);
    for (const message of messages) expect(message).toMatch(/^[A-Z].*Please .*\.$/);
  });
});
