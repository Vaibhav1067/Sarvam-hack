import "server-only";
import { randomInt } from "node:crypto";
import type { z } from "zod";
import type { FamilyResponse, Language, Member, NewMember, VoiceGender } from "../contract";
import { DatabaseError, db, unwrap } from "./client";

export type FamilyRow = { id: string; name: string; invite_code: string; created_at: string };
export type MemberRow = {
  id: string; family_id: string; name: string; relation: string; language: Language;
  voice_gender: VoiceGender; phone: string | null; phone_consent_at: string | null; created_at: string;
};

/** A friendly word to say out loud, and 8 characters (about 10^12 choices) that cannot be guessed. */
const WORDS = ["MANGO", "CHAI", "DIYA", "PEACOCK", "MONSOON", "LADDOO", "SITAR", "JASMINE", "TABLA", "KITE"];
/** Leaves out 0, O, 1, I and L, which are easy to mix up. */
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

function newInviteCode(): string {
  const tail = Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  return `${WORDS[randomInt(WORDS.length)]}-${tail}`;
}

export async function insertFamily(name: string): Promise<FamilyRow> {
  for (let attempt = 0; ; attempt++) {
    try {
      return unwrap(await db().from("families").insert({ name, invite_code: newInviteCode() }).select().single<FamilyRow>());
    } catch (error) {
      if (!(error instanceof DatabaseError && error.isDuplicate) || attempt >= 3) throw error;
    }
  }
}

export async function findFamilyByCode(code: string): Promise<FamilyRow | null> {
  return unwrap(await db().from("families").select().eq("invite_code", code).maybeSingle<FamilyRow>());
}

export async function insertMember(
  familyId: string, member: z.output<typeof NewMember>, hasPhoneConsent = false,
): Promise<MemberRow> {
  return unwrap(await db().from("members").insert({
    family_id: familyId,
    name: member.name,
    relation: member.relation,
    language: member.language,
    voice_gender: member.voiceGender,
    phone: member.phone ?? null,
    phone_consent_at: hasPhoneConsent && member.phone ? new Date().toISOString() : null,
  }).select().single<MemberRow>());
}

/** A member, only if they belong to this family. */
export async function findMember(id: string, familyId: string): Promise<MemberRow | null> {
  return unwrap(await db().from("members").select().eq("id", id).eq("family_id", familyId).maybeSingle<MemberRow>());
}

export async function listMembers(familyId: string): Promise<MemberRow[]> {
  return unwrap(await db().from("members").select().eq("family_id", familyId).order("created_at").returns<MemberRow[]>());
}

/** What other members may see. The phone number is left out on purpose. */
export const toMember = (row: MemberRow): Member => ({
  id: row.id,
  name: row.name,
  relation: row.relation,
  language: row.language,
  voiceGender: row.voice_gender,
  hasPhone: row.phone !== null,
  canBeCalled: row.phone !== null && row.phone_consent_at !== null,
});

export async function familyResponse(me: MemberRow): Promise<FamilyResponse> {
  const [family, members] = await Promise.all([
    db().from("families").select().eq("id", me.family_id).single<FamilyRow>().then(unwrap),
    listMembers(me.family_id),
  ]);
  return {
    me: toMember(me),
    family: { id: family.id, name: family.name, inviteCode: family.invite_code, members: members.map(toMember) },
  };
}
