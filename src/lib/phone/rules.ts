/**
 * Whether the voice agent may phone someone. Pure, so that every rule can be tested. The
 * database applies the gap between calls once more, so that two taps cannot both pass.
 */
import type { ErrorCode } from "../contract";

export type CallRefusal = "switched_off" | "not_in_family" | "no_phone" | "no_consent" | "not_allowed" | "quiet_hours";

/** What the person sees. Each sentence says what to do next. */
export const REFUSALS: Record<CallRefusal, { code: ErrorCode; message: string }> = {
  switched_off: {
    code: "unavailable",
    message: "Story calls are switched off right now. Please record a voice note together instead.",
  },
  not_in_family: {
    code: "not_found",
    message: "We could not find that person in your family. Please pick someone from your family list.",
  },
  no_phone: {
    code: "conflict",
    message: "There is no phone number for them. Please add them again with their number.",
  },
  no_consent: {
    code: "conflict",
    message: "They have not agreed to be called. Please ask them first, then add them again and say they agreed.",
  },
  not_allowed: {
    code: "conflict",
    message: "Ghar FM may not call this number yet. Please ask the person who runs it to add the number to the list.",
  },
  quiet_hours: {
    code: "conflict",
    message: "Story calls go out from 9 in the morning to 8 at night, India time. Please try again then.",
  },
};

const FIRST_HOUR_IST = 9;
/** No call starts at this hour or later. */
const LAST_HOUR_IST = 20;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1_000;

export type CallFacts = {
  /** The switch is on and every setting is present. */
  enabled: boolean;
  /** The family of the person asking for the call. */
  familyId: string;
  member: { familyId: string; phone: string | null; consentAt: string | null } | null;
  /** CALL_ALLOWLIST as written: numbers in +91 format, with commas between. */
  allowlist: string | undefined;
  now: Date;
};

/** An empty list allows nobody. */
const allowedNumbers = (list: string | undefined) =>
  new Set((list ?? "").split(",").map((number) => number.replace(/[\s()-]/g, "")).filter(Boolean));

/** The first rule that stops this call, or null when it may be placed. */
export function refusalFor({ enabled, familyId, member, allowlist, now }: CallFacts): CallRefusal | null {
  if (!enabled) return "switched_off";
  if (!member || member.familyId !== familyId) return "not_in_family";
  if (!member.phone) return "no_phone";
  if (!member.consentAt) return "no_consent";
  if (!allowedNumbers(allowlist).has(member.phone)) return "not_allowed";
  const hourInIndia = new Date(now.getTime() + IST_OFFSET_MS).getUTCHours();
  if (hourInIndia < FIRST_HOUR_IST || hourInIndia >= LAST_HOUR_IST) return "quiet_hours";
  return null;
}
