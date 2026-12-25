/**
 * The browser's only way to the server. One function per route in the contract.
 * Every answer is checked against the contract before a screen sees it.
 * A failed request throws an ApiError with a message written for the person.
 */
import type { z } from "zod";
import {
  CallResponse,
  CallsResponse,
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

const at = (id: string) => encodeURIComponent(id);

export async function createFamily(input: CreateFamilyRequest) {
  return request(FamilyResponse, "/api/families", { method: "POST", json: input });
}

export async function joinFamily(input: JoinFamilyRequest) {
  return request(FamilyResponse, "/api/families/join", { method: "POST", json: input });
}

export async function getFamily() {
  return request(FamilyResponse, "/api/families/me");
}

export async function addMember(input: AddMemberRequest) {
  return request(FamilyResponse, "/api/members", { method: "POST", json: input });
}

export async function listNotes() {
  return request(NotesResponse, "/api/notes");
}

export async function sendNote({ blob, mimeType, durationMs }: NoteUpload) {
  const extension = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
  const form = new FormData();
  form.set("audio", blob, `note.${extension}`);
  form.set("durationMs", String(Math.min(Math.round(durationMs), MAX_NOTE_MS)));
  return request(NoteResponse, "/api/notes", { method: "POST", form });
}

export async function retryNote(noteId: string) {
  return request(NoteResponse, `/api/notes/${at(noteId)}/retry`, { method: "POST" });
}

export async function deleteNote(noteId: string) {
  return request(NotesResponse, `/api/notes/${at(noteId)}`, { method: "DELETE" });
}

export async function createEpisode(input: CreateEpisodeRequest = {}) {
  return request(EpisodeProgressResponse, "/api/episodes", { method: "POST", json: input });
}

export async function advanceEpisode(episodeId: string, input: AdvanceEpisodeRequest, signal?: AbortSignal) {
  return request(EpisodeProgressResponse, `/api/episodes/${at(episodeId)}/advance`, {
    method: "POST",
    json: input,
    signal,
  });
}

export async function listEpisodes() {
  return request(EpisodesResponse, "/api/episodes");
}

export async function getEpisode(episodeId: string, language: Language) {
  return request(EpisodeResponse, `/api/episodes/${at(episodeId)}?language=${language}`);
}

export async function getTalks() {
  return request(TalksResponse, "/api/talks");
}

export async function addTalk(input: TalkRequest) {
  return request(TalksResponse, "/api/talks", { method: "POST", json: input });
}

export async function getCalls() {
  return request(CallsResponse, "/api/calls");
}

export async function placeCall(input: PlaceCallRequest) {
  return request(CallResponse, "/api/calls", { method: "POST", json: input });
}

export async function askStory(input: StoryRequest) {
  return request(StoryResponse, "/api/stories", { method: "POST", json: input });
}

export async function suggestQuestion(input: QuestionRequest) {
  return request(QuestionResponse, "/api/questions", { method: "POST", json: input });
}
