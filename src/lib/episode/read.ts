import "server-only";
import { Language, LANGUAGES, type Episode, type EpisodeSummary, type Segment } from "../contract";
import {
  familyNotesByIds, findEpisode, listEpisodes, listSegments, type EpisodeRow, type SegmentRow,
} from "../db/episodes";
import { listMembers, type MemberRow } from "../db/families";
import { signAudio } from "../db/storage";
import { notFound } from "../server/http";

const HOST_NAME = "Ghar FM";

/** The person to call, with the reason in the listener's language once it is translated. */
function callTarget(episode: EpisodeRow, segments: SegmentRow[], members: Map<string, MemberRow>): Episode["call"] {
  const member = episode.call_member_id ? members.get(episode.call_member_id) : undefined;
  if (!member || !episode.call_reason) return null;
  // The reason is the last line of the goodbye.
  const reason = segments.find((s) => s.kind === "outro")?.text.split("\n").at(-1) || episode.call_reason;
  return { memberId: member.id, name: member.name, relation: member.relation, reason, phone: member.phone };
}

/**
 * One episode as one listener plays it: in the language asked for, else their own, else
 * the first it was made in.
 */
export async function readEpisode(me: MemberRow, episodeId: string, asked: string | null): Promise<Episode> {
  const episode = await findEpisode(episodeId, me.family_id);
  if (!episode) throw notFound("episode");

  const all = await listSegments(episode.id);
  const languages = LANGUAGES.filter((language) => all.some((s) => s.language === language));
  const language = [Language.safeParse(asked).data, me.language].find((l) => l && languages.includes(l))
    ?? languages[0] ?? me.language;
  const own = all.filter((s) => s.language === language);

  const [members, notes, links] = await Promise.all([
    listMembers(me.family_id).then((rows) => new Map(rows.map((row) => [row.id, row]))),
    familyNotesByIds(me.family_id, own.flatMap((s) => (s.kind === "original_voice" && s.note_id ? [s.note_id] : [])))
      .then((rows) => new Map(rows.map((row) => [row.id, row]))),
    signAudio(own.flatMap((s) => (s.status === "ready" && s.audio_path ? [s.audio_path] : []))),
  ]);

  const toSegment = (row: SegmentRow): Segment => {
    const isHost = row.kind === "host" || row.kind === "outro";
    const speaker = row.member_id ? members.get(row.member_id) : undefined;
    // A real recording is in its speaker's language, whoever is listening.
    const recorded = row.kind === "original_voice" && row.note_id
      ? (notes.get(row.note_id)?.language_code ?? speaker?.language) : undefined;
    return {
      id: row.id,
      position: row.position,
      kind: row.kind,
      memberId: row.member_id,
      speakerName: isHost ? HOST_NAME : (speaker?.name ?? "Family"),
      audioLanguage: recorded ?? language,
      text: row.text,
      audioUrl: (row.status === "ready" && row.audio_path && links.get(row.audio_path)) || null,
      startMs: 0,
      endMs: row.end_ms,
    };
  };

  return {
    id: episode.id,
    title: episode.title ?? "New episode",
    status: episode.status,
    language,
    languages,
    segments: own.map(toSegment),
    call: callTarget(episode, own, members),
    createdAt: new Date(episode.created_at).toISOString(),
  };
}

/** The family's episodes, newest first. */
export async function readEpisodeList(familyId: string): Promise<EpisodeSummary[]> {
  return (await listEpisodes(familyId)).map((episode) => ({
    id: episode.id,
    title: episode.title,
    status: episode.status,
    createdAt: new Date(episode.created_at).toISOString(),
  }));
}
