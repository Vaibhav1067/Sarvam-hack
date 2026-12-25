/**
 * The contract between the browser and the server.
 *
 * Every object that crosses the network is described here once, as a Zod schema with a
 * matching TypeScript type. Routes validate requests with it and the browser validates
 * responses with it. Do not change a shape without checking both sides.
 */
import { z } from "zod";

// ---------------------------------------------------------------------------
// Shared values
// ---------------------------------------------------------------------------

/** Languages a member can choose to listen in. */
export const LANGUAGES = [
  "hi-IN", "en-IN", "ta-IN", "te-IN", "kn-IN", "mr-IN", "bn-IN", "gu-IN", "pa-IN",
] as const;
export const Language = z.enum(LANGUAGES);
export type Language = z.infer<typeof Language>;

/** Which generated voice reads this member's words to people who speak another language. */
export const VoiceGender = z.enum(["female", "male"]);
export type VoiceGender = z.infer<typeof VoiceGender>;

export const NoteStatus = z.enum(["uploaded", "transcribing", "ready", "failed"]);
export type NoteStatus = z.infer<typeof NoteStatus>;

/** "recording" came from the app. "phone" came from a call with the voice agent. */
export const NoteSource = z.enum(["recording", "phone"]);
export type NoteSource = z.infer<typeof NoteSource>;

export const EpisodeStatus = z.enum(["scripting", "voicing", "ready", "failed"]);
export type EpisodeStatus = z.infer<typeof EpisodeStatus>;

/**
 * host              the presenter, in the listener's language
 * original_voice    the family member's real recording
 * translated_voice  the same words in the listener's language, in a generated voice
 * outro             the presenter's goodbye, with the reason to call someone
 */
export const SegmentKind = z.enum(["host", "original_voice", "translated_voice", "outro"]);
export type SegmentKind = z.infer<typeof SegmentKind>;

/** Longest recording we accept. Saaras refuses anything over 30 seconds. */
export const MAX_NOTE_MS = 28_000;
/** Shorter than this is almost always an accidental tap. */
export const MIN_NOTE_MS = 1_500;
export const MIN_EPISODE_NOTES = 2;
export const MAX_EPISODE_NOTES = 6;

const Id = z.uuid();
const Timestamp = z.string();
const Name = z.string().trim().min(1, "Please type a name.").max(40, "Please use a shorter name.");

/** An Indian mobile number. Accepts everyday formats and returns +91XXXXXXXXXX. */
export const PhoneNumber = z
  .string()
  .transform((raw) => raw.replace(/[\s()-]/g, "").replace(/^(?:\+91|91(?=\d{10}$)|0)/, ""))
  .refine((digits) => /^[6-9]\d{9}$/.test(digits), "Please type a 10 digit Indian mobile number.")
  .transform((digits) => `+91${digits}`);

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export const ErrorCode = z.enum([
  "invalid_request", // the form or file has a problem the person can fix
  "not_signed_in", // no family cookie
  "not_found", // missing, or it belongs to another family
  "conflict", // the action does not fit the current state
  "rate_limited", // too many tries by this person or family
  "daily_limit", // the app has used its credits for today
  "unavailable", // Sarvam, storage or a feature is not reachable right now
  "server_error",
]);
export type ErrorCode = z.infer<typeof ErrorCode>;

/** Every failed request returns this shape. "message" is written for the person using the app. */
export const ErrorResponse = z.object({
  error: z.object({ code: ErrorCode, message: z.string() }),
});
export type ErrorResponse = z.infer<typeof ErrorResponse>;

// ---------------------------------------------------------------------------
// Families
// ---------------------------------------------------------------------------

export const Member = z.object({
  id: Id,
  name: z.string(),
  relation: z.string(),
  language: Language,
  voiceGender: VoiceGender,
  /** The number itself is only sent with an episode, for its Call button. */
  hasPhone: z.boolean(),
  /** True when this person agreed to be phoned by the voice agent. */
  canBeCalled: z.boolean(),
});
export type Member = z.infer<typeof Member>;

export const NewMember = z.object({
  name: Name,
  /** How the family calls them, such as Dadi, Appa or Chithi. */
  relation: Name,
  language: Language,
  voiceGender: VoiceGender,
  phone: PhoneNumber.optional(),
});
export type NewMember = z.input<typeof NewMember>;

/** POST /api/families. Starts a family and signs in its first member. */
export const CreateFamilyRequest = z.object({
  familyName: z.string().trim().min(1, "Please type a family name.").max(60, "Please use a shorter family name."),
  member: NewMember,
});
export type CreateFamilyRequest = z.input<typeof CreateFamilyRequest>;

/** POST /api/families/join. Adds the person to a family and signs them in. */
export const JoinFamilyRequest = z.object({
  inviteCode: z.string().trim().toUpperCase().min(1, "Please type the invite code.").max(20),
  member: NewMember,
});
export type JoinFamilyRequest = z.input<typeof JoinFamilyRequest>;

/** Returned by both routes above and by GET /api/families/me. */
export const FamilyResponse = z.object({
  /** The member using this device. */
  me: Member,
  family: z.object({
    id: Id,
    name: z.string(),
    inviteCode: z.string(),
    members: z.array(Member),
  }),
});
export type FamilyResponse = z.infer<typeof FamilyResponse>;

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export const Note = z.object({
  id: Id,
  memberId: Id,
  source: NoteSource,
  durationMs: z.number().int().nonnegative(),
  status: NoteStatus,
  /** Why it failed, in words for the person. Null unless status is "failed". */
  error: z.string().nullable(),
  transcript: z.string().nullable(),
  transcriptEn: z.string().nullable(),
  /** What Saaras heard. It can be a language outside our list. */
  languageCode: z.string().nullable(),
  /** False once the note has been used in an episode. */
  isNew: z.boolean(),
  createdAt: Timestamp,
});
export type Note = z.infer<typeof Note>;

/**
 * POST /api/notes takes multipart form data, not JSON:
 *   audio       the recording
 *   durationMs  its length, measured by the recorder
 */
export const CreateNoteFields = z.object({
  durationMs: z.coerce
    .number()
    .int()
    .min(MIN_NOTE_MS, "That was very short. Please record for a few seconds.")
    .max(MAX_NOTE_MS + 500, "Please keep it under 28 seconds."),
});
export const NoteResponse = z.object({ note: Note });
export type NoteResponse = z.infer<typeof NoteResponse>;

/** GET /api/notes. Newest first. */
export const NotesResponse = z.object({ notes: z.array(Note) });
export type NotesResponse = z.infer<typeof NotesResponse>;

// ---------------------------------------------------------------------------
// Episodes
// ---------------------------------------------------------------------------

/** POST /api/episodes. Without noteIds the server picks the newest unused notes. */
export const CreateEpisodeRequest = z.object({
  noteIds: z.array(Id).min(MIN_EPISODE_NOTES).max(MAX_EPISODE_NOTES).optional(),
});
export type CreateEpisodeRequest = z.infer<typeof CreateEpisodeRequest>;

/** How far the audio is. The browser shows this while it calls the advance route. */
export const EpisodeProgress = z.object({
  id: Id,
  status: EpisodeStatus,
  done: z.number().int(),
  total: z.number().int(),
  failed: z.number().int(),
  /** Languages that can be played now, even if others are still being made. */
  readyLanguages: z.array(Language),
  /** What just happened, such as "Translated Dadi into Tamil". */
  message: z.string(),
});
export type EpisodeProgress = z.infer<typeof EpisodeProgress>;

/** Returned by POST /api/episodes and POST /api/episodes/[id]/advance. */
export const EpisodeProgressResponse = z.object({ progress: EpisodeProgress });
export type EpisodeProgressResponse = z.infer<typeof EpisodeProgressResponse>;

/** POST /api/episodes/[id]/advance. Does one piece of work, then returns the progress. */
export const AdvanceEpisodeRequest = z.object({
  /** This listener's language is made first. */
  language: Language,
  /** Try the failed segments again. Finished ones are never paid for twice. */
  retryFailed: z.boolean().optional(),
});
export type AdvanceEpisodeRequest = z.infer<typeof AdvanceEpisodeRequest>;

export const Segment = z.object({
  id: Id,
  position: z.number().int(),
  kind: SegmentKind,
  /** Null for the host. */
  memberId: Id.nullable(),
  speakerName: z.string(),
  /** Language of the audio. For original_voice this is the speaker's own language. */
  audioLanguage: z.string(),
  text: z.string(),
  /** A signed link that expires. Null means show the text and carry on. */
  audioUrl: z.string().nullable(),
  /** The part of the file to play. endMs null means to the end. */
  startMs: z.number().int(),
  endMs: z.number().int().nullable(),
});
export type Segment = z.infer<typeof Segment>;

/** The reason to pick up the phone, shown on the last screen. */
export const CallTarget = z.object({
  memberId: Id,
  name: z.string(),
  relation: z.string(),
  reason: z.string(),
  phone: z.string().nullable(),
});
export type CallTarget = z.infer<typeof CallTarget>;

/** GET /api/episodes/[id]?language= */
export const EpisodeResponse = z.object({
  episode: z.object({
    id: Id,
    title: z.string(),
    status: EpisodeStatus,
    language: Language,
    /** Every language this episode is made in. */
    languages: z.array(Language),
    segments: z.array(Segment),
    call: CallTarget.nullable(),
    createdAt: Timestamp,
  }),
});
export type EpisodeResponse = z.infer<typeof EpisodeResponse>;
export type Episode = EpisodeResponse["episode"];

export const EpisodeSummary = z.object({
  id: Id,
  title: z.string().nullable(),
  status: EpisodeStatus,
  createdAt: Timestamp,
});
export type EpisodeSummary = z.infer<typeof EpisodeSummary>;

/** GET /api/episodes. Newest first. */
export const EpisodesResponse = z.object({ episodes: z.array(EpisodeSummary) });
export type EpisodesResponse = z.infer<typeof EpisodesResponse>;
