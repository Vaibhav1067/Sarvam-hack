/** Asks the voice agent to phone a family member with one question. */
import "server-only";
import { callsToMember, claimCall, markNotPlaced, markRinging, type CallRow } from "../db/calls";
import { familyResponse, findMember, type MemberRow } from "../db/families";
import { translate } from "../sarvam/translate";
import { ApiProblem } from "../server/http";
import { limit } from "../server/limits";
import { languageOfText } from "../typedLanguage";
import { placeCall, VoiceError } from "./client";
import { phoneSettings } from "./config";
import { agentLanguageName } from "./languages";
import { CALL_GAP_SECONDS, REFUSALS, refusalFor, type CallRefusal } from "./rules";
import { webhookToken } from "./token";

const NOT_PLACED = "The call could not be placed. Please try again in a little while.";
const UNSURE = "We could not tell whether the call went through. Please wait, and try again tomorrow if their phone did not ring.";

const refuse = (refusal: CallRefusal) => new ApiProblem(REFUSALS[refusal].code, REFUSALS[refusal].message);

export async function startStoryCall(caller: MemberRow, memberId: string, question: string): Promise<CallRow> {
  const settings = phoneSettings();
  const member = await findMember(memberId, caller.family_id);
  const refusal = refusalFor({
    enabled: settings !== null,
    familyId: caller.family_id,
    member: member && { familyId: member.family_id, phone: member.phone, consentAt: member.phone_consent_at },
    allowlist: process.env.CALL_ALLOWLIST,
    now: new Date(),
    recentCalls: member
      ? (await callsToMember(member.id)).map((c) => ({ status: c.status, attemptId: c.attempt_id, createdAt: c.created_at }))
      : [],
  });
  if (refusal) throw refuse(refusal);
  // The rules above have checked all three.
  if (!settings || !member?.phone) throw refuse("switched_off");

  await limit("callByFamily", caller.family_id);
  // Written down before anything is sent, so that a second tap finds it.
  const call = await claimCall(caller.family_id, member.id, caller.id, CALL_GAP_SECONDS);
  if (!call) throw refuse("called_recently");

  let variables: Record<string, string>;
  try {
    const { family } = await familyResponse(caller);
    variables = {
      member_name: member.name,
      family_name: family.name,
      caller_name: caller.name,
      question: await translate({
        text: question, from: languageOfText(question, caller.language), to: member.language,
        gender: caller.voice_gender, scope: { familyId: caller.family_id },
      }),
      language: agentLanguageName(member.language),
    };
  } catch (error) {
    await markNotPlaced(call.id);
    throw error;
  }

  let attemptId: string;
  try {
    ({ attemptId } = await placeCall(settings, {
      toPhone: member.phone,
      languageName: agentLanguageName(member.language),
      variables,
      metadata: { call_id: call.id, token: webhookToken(settings.webhookSecret, call.id) },
    }));
  } catch (error) {
    if (!(error instanceof VoiceError)) throw error;
    console.error(`Story call: ${error.message}`);
    if (error.outcome === "uncertain") throw new ApiProblem("unavailable", UNSURE);
    await markNotPlaced(call.id);
    throw new ApiProblem("unavailable", NOT_PLACED);
  }
  return markRinging(call.id, attemptId);
}
