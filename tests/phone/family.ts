/** An invented family for the phone tests: Kavin asks for a call, and Asha is phoned. */
import { POST as addMember } from "@/app/api/members/route";
import { FamilyResponse, type AddMemberRequest } from "@/lib/contract";
import { call, createFamily, person } from "../helpers/api";

export const ASHA_PHONE = "+919876543210";

export async function phoneFamily(familyName = "Sharma", change: Partial<AddMemberRequest> = {}) {
  const { cookie, data } = await createFamily(familyName, person({ name: "Kavin", language: "ta-IN", voiceGender: "male" }));
  const body: AddMemberRequest = {
    ...person({ name: "Asha", relation: "Dadi" }), phone: ASHA_PHONE, phoneConsent: true, ...change,
  };
  const family = FamilyResponse.parse(await (await call(addMember, { cookie, body })).json()).family;
  return { cookie, familyId: family.id, kavin: data.me, asha: family.members.find((m) => m.id !== data.me.id)! };
}
