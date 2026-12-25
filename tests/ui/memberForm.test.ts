import { describe, expect, it } from "vitest";
import { CreateFamilyRequest, JoinFamilyRequest } from "@/lib/contract";
import { emptyMember, fieldErrors, toNewMember } from "@/lib/ui/memberForm";

const filled = { ...emptyMember, name: "Ravi", relation: "Appa", language: "ta-IN", voiceGender: "male" } as const;

describe("the member form", () => {
  it("leaves out an empty phone number", () => {
    expect(toNewMember(filled)).not.toHaveProperty("phone");
    expect(toNewMember({ ...filled, phone: "98765 43210" }).phone).toBe("98765 43210");
  });

  it("says what to do about each missing answer", () => {
    const result = CreateFamilyRequest.safeParse({ familyName: "", member: toNewMember(emptyMember) });
    expect(result.success).toBe(false);
    expect(fieldErrors(result.error!)).toMatchObject({
      familyName: "Please type a family name.",
      name: "Please type a name.",
      relation: "Please type what the family calls you.",
      language: "Please choose a language.",
      voiceGender: "Please choose a voice.",
    });
  });

  it("explains a phone number that is too short", () => {
    const result = JoinFamilyRequest.safeParse({ inviteCode: "A1", member: toNewMember({ ...filled, phone: "123" }) });
    expect(fieldErrors(result.error!)).toEqual({ phone: "Please type a 10 digit Indian mobile number." });
  });
});
