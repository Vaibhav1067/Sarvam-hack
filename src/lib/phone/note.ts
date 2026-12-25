/**
 * Turns an agreed story into a note. Only the family member's own words are used, in the
 * language they spoke. No recording is kept, so a phone note is never a "real voice".
 */
import "server-only";
import type { CallRow } from "../db/calls";
import { DatabaseError, db, unwrap } from "../db/client";
import type { MemberRow } from "../db/families";
import { insertNote, updateNote } from "../db/notes";
import { translate } from "../sarvam/translate";
import { fetchTranscript } from "./client";
import { agentSettings } from "./config";
import { codeForLanguageName } from "./languages";
import type { WebhookResult } from "./webhook";
import { storyTurns } from "./words";

type Words = { turns: string[]; languageCode: string };

/** Their turns in the original language, or in English when that cannot be fetched. */
async function theirWords(member: MemberRow, result: WebhookResult): Promise<Words> {
  const settings = agentSettings();
  if (settings && result.interaction_id) {
    try {
      const messages = await fetchTranscript(settings, result.interaction_id);
      if (messages.length > 0) {
        const spoken = messages.filter((message) => message.role === "user");
        const turns = storyTurns(spoken.map((message) => message.content));
        // The longest turn says best which language the story is in.
        const main = spoken.filter((message) => turns.includes(message.content.trim()))
          .toSorted((a, b) => b.content.length - a.content.length)[0];
        return { turns, languageCode: codeForLanguageName(main?.language_name) ?? member.language };
      }
    } catch (error) {
      console.error(`Transcript not fetched: ${error instanceof Error ? error.message : "unknown"}`);
    }
  }
  const english = (result.interaction_transcript ?? []).filter((turn) => turn.role === "user");
  return { turns: storyTurns(english.map((turn) => turn.en_text ?? "")), languageCode: "en-IN" };
}

/**
 * Makes the note for a call and returns the words it holds, or null if there were none.
 * The note has the call's id, so however often this runs there is only one.
 */
export async function makePhoneNote(call: CallRow, member: MemberRow, result: WebhookResult): Promise<string[] | null> {
  const { turns, languageCode } = await theirWords(member, result);
  if (turns.length === 0) return null;
  const words = {
    transcript: turns.join(" "),
    language_code: languageCode,
    duration_ms: Math.round((result.duration ?? 0) * 1_000),
  };

  try {
    await insertNote({
      id: call.id, family_id: call.family_id, member_id: member.id, source: "phone",
      audio_path: null, status: "transcribing", ...words,
    });
  } catch (error) {
    // An earlier delivery got this far.
    if (!(error instanceof DatabaseError && error.isDuplicate)) throw error;
  }

  try {
    const transcriptEn = await translate({
      text: words.transcript, from: languageCode, to: "en-IN", gender: member.voice_gender,
      scope: { familyId: call.family_id, noteId: call.id },
    });
    await updateNote(call.id, { ...words, transcript_en: transcriptEn, status: "ready" });
  } catch (error) {
    // Nothing half made stays behind. The next delivery starts again.
    unwrap(await db().from("notes").delete().eq("id", call.id).eq("status", "transcribing"));
    throw error;
  }
  return turns;
}
