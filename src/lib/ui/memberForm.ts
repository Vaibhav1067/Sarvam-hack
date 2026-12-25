/** The answers in the forms that describe a person, before the contract has checked them. */
import type { z } from "zod";
import type { Language, NewMember, VoiceGender } from "../contract";

export type MemberValues = {
  name: string;
  relation: string;
  language: Language | "";
  voiceGender: VoiceGender | "";
  phone: string;
};

export const emptyMember: MemberValues = { name: "", relation: "", language: "", voiceGender: "", phone: "" };

export function toNewMember({ phone, language, voiceGender, ...rest }: MemberValues): NewMember {
  return {
    ...rest,
    // An unanswered choice is left for the contract to reject.
    language: language as Language,
    voiceGender: voiceGender as VoiceGender,
    ...(phone.trim() ? { phone: phone.trim() } : {}),
  };
}

const clearer: Record<string, string> = {
  relation: "Please type what the family calls you.",
  language: "Please choose a language.",
  voiceGender: "Please choose a voice.",
};

/** The first problem with each field, keyed by the field's name. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const found: Record<string, string> = {};
  for (const issue of error.issues) {
    const name = String(issue.path.at(-1) ?? "form");
    const tooLong = issue.code === "too_big";
    found[name] ??= !tooLong && clearer[name] ? clearer[name] : issue.message;
  }
  return found;
}
