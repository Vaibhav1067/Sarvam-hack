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

/** Languages a member can choose to listen in: every language that Bulbul speaks. */
export const LANGUAGES = [
  "hi-IN", "en-IN", "ta-IN", "te-IN", "kn-IN", "mr-IN", "bn-IN", "gu-IN", "pa-IN", "ml-IN",
  "od-IN",
] as const;
export const Language = z.enum(LANGUAGES);
export type Language = z.infer<typeof Language>;

/** Which generated voice reads this member's words to people who speak another language. */
export const VoiceGender = z.enum(["female", "male"]);
export type VoiceGender = z.infer<typeof VoiceGender>;

export const NoteStatus = z.enum(["uploaded", "transcribing", "ready", "failed"]);
export type NoteStatus = z.infer<typeof NoteStatus>;

/**
 * "recording" came from the app. "phone" came from a call with the voice agent. "letter" is a
 * photo of something written, such as an old letter or a recipe. Only a recording has sound.
 */
export const NoteSource = z.enum(["recording", "phone", "letter"]);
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
/** Longest video wish. Dubbing is paid by the second, for every language. */
export const MAX_WISH_MS = 15_000;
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
  /** True when this person sounded unwell, upset or in danger. Show "Please call [name] now". */
  needsCall: z.boolean(),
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
// Letters: a photo of something written
// ---------------------------------------------------------------------------

// POST /api/letters takes multipart form data: "photo", a JPEG, PNG or WebP image of up to 4 MB.
// Returns NoteResponse with source "letter" and status "transcribing".
// POST /api/letters/[id]/advance looks whether it has been read. Returns NoteResponse. The
// browser calls it every few seconds until the status is "ready" or "failed".

// ---------------------------------------------------------------------------
// Speaking instead of typing
// ---------------------------------------------------------------------------

/**
 * POST /api/dictate takes the same multipart form as POST /api/notes. The recording is not
 * kept. The text is tidy: no "um", and with punctuation. It is empty when nothing was heard.
 */
export const DictateResponse = z.object({ text: z.string(), languageCode: z.string().nullable() });
export type DictateResponse = z.infer<typeof DictateResponse>;

// ---------------------------------------------------------------------------
// Video wishes
// ---------------------------------------------------------------------------

export const WishStatus = z.enum(["uploaded", "dubbing", "ready", "failed"]);
export type WishStatus = z.infer<typeof WishStatus>;

export const Wish = z.object({
  id: Id,
  memberId: Id,
  status: WishStatus,
  /** Why it failed, in words for the person. Null unless status is "failed". */
  error: z.string().nullable(),
  /** The video as it was recorded. A signed link that expires. */
  originalUrl: z.string().nullable(),
  /** The same video dubbed into my language. Null when it is not ready, or needs no dub. */
  dubbedUrl: z.string().nullable(),
  createdAt: Timestamp,
});
export type Wish = z.infer<typeof Wish>;

/** POST /api/wishes takes multipart form data: "video", up to 4 MB, and "durationMs". */
export const CreateWishFields = z.object({
  durationMs: z.coerce
    .number()
    .int()
    .min(MIN_NOTE_MS, "That was very short. Please record for a few seconds.")
    .max(MAX_WISH_MS + 500, "Please keep it under 15 seconds."),
});
/** Returned by POST /api/wishes and POST /api/wishes/[id]/advance. */
export const WishResponse = z.object({ wish: Wish });
export type WishResponse = z.infer<typeof WishResponse>;
/** GET /api/wishes, newest first, and DELETE /api/wishes/[id], which removes it for everyone. */
export const WishesResponse = z.object({
  /** False hides the whole feature, because dubbing costs much more than anything else. */
  enabled: z.boolean(),
  wishes: z.array(Wish),
});
export type WishesResponse = z.infer<typeof WishesResponse>;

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

// ---------------------------------------------------------------------------
// Family members without a smartphone
// ---------------------------------------------------------------------------

/**
 * POST /api/members. Adds someone who will take part by phone. Returns FamilyResponse.
 * phoneConsent means the person adding them has asked, and they agreed to be called.
 */
export const AddMemberRequest = NewMember.extend({ phoneConsent: z.boolean() });
export type AddMemberRequest = z.input<typeof AddMemberRequest>;

// DELETE /api/notes/[id] removes the note, its audio, everything made from it and the
// episodes it was in. Returns NotesResponse.
// POST /api/notes/[id]/retry transcribes a failed note again. Returns NoteResponse.

// ---------------------------------------------------------------------------
// "Did you talk?"
// ---------------------------------------------------------------------------

/** POST /api/talks. Someone called a family member after an episode. */
export const TalkRequest = z.object({ memberId: Id, episodeId: Id.nullable() });
export type TalkRequest = z.infer<typeof TalkRequest>;

/** Returned by GET and POST /api/talks. Family calls in the last seven days. */
export const TalksResponse = z.object({ thisWeek: z.number().int() });
export type TalksResponse = z.infer<typeof TalksResponse>;

// ---------------------------------------------------------------------------
// Phone agent
// ---------------------------------------------------------------------------

export const CallStatus = z.enum([
  "placing", "ringing", "completed", "declined", "no_answer", "busy", "failed",
]);
export type CallStatus = z.infer<typeof CallStatus>;

export const Call = z.object({ id: Id, memberId: Id, status: CallStatus, createdAt: Timestamp });
export type Call = z.infer<typeof Call>;

/** POST /api/calls. The voice agent phones this member and asks one question. */
export const PlaceCallRequest = z.object({
  memberId: Id,
  question: z.string().trim().min(5, "Please write a question.").max(200, "Please use a shorter question."),
});
export type PlaceCallRequest = z.input<typeof PlaceCallRequest>;
export const CallResponse = z.object({ call: Call });
export type CallResponse = z.infer<typeof CallResponse>;

/** GET /api/calls */
export const CallsResponse = z.object({
  /** False hides the whole feature. */
  enabled: z.boolean(),
  calls: z.array(Call),
  /** People who sounded unwell or upset on the phone. Show "Please call [name] now". */
  alerts: z.array(z.object({ callId: Id, memberId: Id, name: z.string(), phone: z.string().nullable() })),
});
export type CallsResponse = z.infer<typeof CallsResponse>;

// ---------------------------------------------------------------------------
// Family memory
// ---------------------------------------------------------------------------

/** POST /api/stories. Answers a question using only this family's notes. */
export const StoryRequest = z.object({
  question: z.string().trim().min(3, "Please type a question.").max(300, "Please ask a shorter question."),
});
export type StoryRequest = z.input<typeof StoryRequest>;

export const StoryResponse = z.object({
  /** False when the notes do not contain the answer. */
  found: z.boolean(),
  answer: z.string(),
  /** The notes the answer came from. */
  sources: z.array(z.object({
    noteId: Id, memberId: Id, speakerName: z.string(), text: z.string(),
    audioUrl: z.string().nullable(), createdAt: Timestamp,
  })),
  /** Who in the family may know, when the answer was not found. */
  askMemberId: Id.nullable(),
});
export type StoryResponse = z.infer<typeof StoryResponse>;

/** POST /api/questions. Suggests one gentle question for a member. The family can edit it. */
export const QuestionRequest = z.object({ memberId: Id });
export type QuestionRequest = z.infer<typeof QuestionRequest>;
export const QuestionResponse = z.object({ question: z.string() });
export type QuestionResponse = z.infer<typeof QuestionResponse>;
