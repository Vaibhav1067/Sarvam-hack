/**
 * The browser's only way to the server. One function per route in the contract.
 * Every answer is checked against the contract before a screen sees it.
 * With NEXT_PUBLIC_USE_MOCKS=true the same functions answer from sample data.
 */
import type { z } from "zod";
import {
  CallResponse,
  CallsResponse,
  DictateResponse,
  EpisodeProgressResponse,
  EpisodeResponse,
  EpisodesResponse,
  ErrorResponse,
  FamilyResponse,
  MAX_NOTE_MS,
  NoteResponse,
  NotesResponse,
  QuestionResponse,
  StoryResponse,
  TalksResponse,
  WishesResponse,
  WishResponse,
  type AddMemberRequest,
  type AdvanceEpisodeRequest,
  type CreateEpisodeRequest,
  type CreateFamilyRequest,
  type ErrorCode,
  type JoinFamilyRequest,
  type Language,
  type PlaceCallRequest,
  type QuestionRequest,
  type StoryRequest,
  type TalkRequest,
} from "./contract";

export type ApiErrorCode = ErrorCode | "offline";

export class ApiError extends Error {
  readonly code: ApiErrorCode;

  constructor(code: ApiErrorCode, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
  }
}

const OFFLINE = "You are offline. Check the network, then try again.";
const BROKEN = "Something went wrong on our side. Please try again in a minute.";

export type NoteUpload = { blob: Blob; mimeType: string; durationMs: number };

async function request<S extends z.ZodType>(
  schema: S,
  path: string,
  options: { method?: "GET" | "POST" | "DELETE"; json?: unknown; form?: FormData; signal?: AbortSignal } = {},
): Promise<z.output<S>> {
  const { method = "GET", json, form, signal } = options;
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      signal,
      body: json === undefined ? form : JSON.stringify(json),
      headers: json === undefined ? undefined : { "Content-Type": "application/json" },
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("offline", OFFLINE);
  }

  const body: unknown = await response.json().catch(() => undefined);
  if (!response.ok) {
    const failure = ErrorResponse.safeParse(body);
    if (failure.success) throw new ApiError(failure.data.error.code, failure.data.error.message);
    throw new ApiError("server_error", BROKEN);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError("server_error", BROKEN);
  return parsed.data;
}

/** A recording as the routes for notes and spoken questions take it. */
function recordingForm({ blob, mimeType, durationMs }: NoteUpload): FormData {
  const extension = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
  const form = new FormData();
  form.set("audio", blob, `note.${extension}`);
  form.set("durationMs", String(Math.min(Math.round(durationMs), MAX_NOTE_MS)));
  return form;
}

const mocking = () => process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const fake = () => import("./ui/fakeApi");
const at = (id: string) => encodeURIComponent(id);

export async function createFamily(input: CreateFamilyRequest) {
  if (mocking()) return (await fake()).createFamily(input);
  return request(FamilyResponse, "/api/families", { method: "POST", json: input });
}

export async function joinFamily(input: JoinFamilyRequest) {
  if (mocking()) return (await fake()).joinFamily(input);
  return request(FamilyResponse, "/api/families/join", { method: "POST", json: input });
}

export async function getFamily() {
  if (mocking()) return (await fake()).getFamily();
  return request(FamilyResponse, "/api/families/me");
}

export async function addMember(input: AddMemberRequest) {
  if (mocking()) return (await fake()).addMember(input);
  return request(FamilyResponse, "/api/members", { method: "POST", json: input });
}

export async function listNotes() {
  if (mocking()) return (await fake()).listNotes();
  return request(NotesResponse, "/api/notes");
}

export async function sendNote(recording: NoteUpload) {
  if (mocking()) return (await fake()).sendNote(recording);
  return request(NoteResponse, "/api/notes", { method: "POST", form: recordingForm(recording) });
}

/** Turns a spoken question into tidy text. The recording is not kept. */
export async function dictate(recording: NoteUpload) {
  if (mocking()) return (await fake()).dictate();
  return request(DictateResponse, "/api/dictate", { method: "POST", form: recordingForm(recording) });
}

/** A photo of a letter or a recipe. It becomes a note once it has been read. */
export async function sendLetter(photo: Blob) {
  if (mocking()) return (await fake()).sendLetter();
  const form = new FormData();
  form.set("photo", photo, "letter");
  return request(NoteResponse, "/api/letters", { method: "POST", form });
}

export async function checkLetter(noteId: string) {
  if (mocking()) return (await fake()).checkLetter(noteId);
  return request(NoteResponse, `/api/letters/${at(noteId)}/advance`, { method: "POST" });
}

export async function listWishes() {
  if (mocking()) return (await fake()).listWishes();
  return request(WishesResponse, "/api/wishes");
}

export async function sendWish(video: Blob, durationMs: number) {
  if (mocking()) return (await fake()).sendWish();
  const form = new FormData();
  form.set("video", video, "wish");
  form.set("durationMs", String(Math.round(durationMs)));
  return request(WishResponse, "/api/wishes", { method: "POST", form });
}

export async function checkWish(wishId: string) {
  if (mocking()) return (await fake()).checkWish(wishId);
  return request(WishResponse, `/api/wishes/${at(wishId)}/advance`, { method: "POST" });
}

export async function deleteWish(wishId: string) {
  if (mocking()) return (await fake()).deleteWish(wishId);
  return request(WishesResponse, `/api/wishes/${at(wishId)}`, { method: "DELETE" });
}

export async function retryNote(noteId: string) {
  if (mocking()) return (await fake()).retryNote(noteId);
  return request(NoteResponse, `/api/notes/${at(noteId)}/retry`, { method: "POST" });
}

export async function deleteNote(noteId: string) {
  if (mocking()) return (await fake()).deleteNote(noteId);
  return request(NotesResponse, `/api/notes/${at(noteId)}`, { method: "DELETE" });
}

export async function createEpisode(input: CreateEpisodeRequest = {}) {
  if (mocking()) return (await fake()).createEpisode(input);
  return request(EpisodeProgressResponse, "/api/episodes", { method: "POST", json: input });
}

export async function advanceEpisode(episodeId: string, input: AdvanceEpisodeRequest, signal?: AbortSignal) {
  if (mocking()) return (await fake()).advanceEpisode(episodeId, input);
  return request(EpisodeProgressResponse, `/api/episodes/${at(episodeId)}/advance`, {
    method: "POST",
    json: input,
    signal,
  });
}

export async function listEpisodes() {
  if (mocking()) return (await fake()).listEpisodes();
  return request(EpisodesResponse, "/api/episodes");
}

export async function getEpisode(episodeId: string, language: Language) {
  if (mocking()) return (await fake()).getEpisode(episodeId, language);
  return request(EpisodeResponse, `/api/episodes/${at(episodeId)}?language=${language}`);
}

export async function getTalks() {
  if (mocking()) return (await fake()).getTalks();
  return request(TalksResponse, "/api/talks");
}

export async function addTalk(input: TalkRequest) {
  if (mocking()) return (await fake()).addTalk(input);
  return request(TalksResponse, "/api/talks", { method: "POST", json: input });
}

export async function getCalls() {
  if (mocking()) return (await fake()).getCalls();
  return request(CallsResponse, "/api/calls");
}

export async function placeCall(input: PlaceCallRequest) {
  if (mocking()) return (await fake()).placeCall(input);
  return request(CallResponse, "/api/calls", { method: "POST", json: input });
}

export async function askStory(input: StoryRequest) {
  if (mocking()) return (await fake()).askStory(input);
  return request(StoryResponse, "/api/stories", { method: "POST", json: input });
}

export async function suggestQuestion(input: QuestionRequest) {
  if (mocking()) return (await fake()).suggestQuestion(input);
  return request(QuestionResponse, "/api/questions", { method: "POST", json: input });
}
