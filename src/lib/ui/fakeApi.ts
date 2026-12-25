/**
 * The pretend server behind NEXT_PUBLIC_USE_MOCKS. Only src/lib/api.ts may import it.
 * It keeps its state in memory, so a reload starts again with the sample family.
 */
import {
  AddMemberRequest,
  CreateFamilyRequest,
  JoinFamilyRequest,
  type AdvanceEpisodeRequest,
  type Call,
  type CreateEpisodeRequest,
  type EpisodeProgress,
  type EpisodeSummary,
  type FamilyResponse,
  type Language,
  type Member,
  type Note,
  type Wish,
  type PlaceCallRequest,
  type QuestionRequest,
  type StoryRequest,
  type TalkRequest,
} from "../contract";
import { mockEpisode, mockFamily, mockNotes } from "../mocks";
import { ApiError, type NoteUpload } from "../api";
import { englishName } from "./languages";

const SAMPLE_EPISODE = "00000000-0000-4000-8000-000000000400";
const STEPS = 8;

const pause = (ms = 250) => new Promise((resolve) => setTimeout(resolve, ms));
let made = 0;
const newId = () => `10000000-0000-4000-8000-${String(++made).padStart(12, "0")}`;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

let family: FamilyResponse = structuredClone(mockFamily);
let notes: Note[] = mockNotes.notes.map((note, i) => ({ ...note, createdAt: hoursAgo(5 + i * 20) })).slice(0, 3);
let episodes: EpisodeSummary[] = [
  { id: SAMPLE_EPISODE, title: "Pickle, sambar and a mango tree", status: "ready", createdAt: hoursAgo(30) },
];
const building = new Map<string, { done: number; languages: Language[] }>();
let calls: (Call & { asked: number })[] = [];
let talks = 1;

function member(input: unknown, canBeCalled = false): Member {
  const { name, relation, language, voiceGender, phone } = AddMemberRequest.omit({ phoneConsent: true }).parse(input);
  return { id: newId(), name, relation, language, voiceGender, hasPhone: phone !== undefined, canBeCalled };
}

export async function createFamily(input: unknown) {
  await pause();
  const request = CreateFamilyRequest.parse(input);
  const me = member((input as { member: unknown }).member);
  family = { me, family: { id: newId(), name: request.familyName, inviteCode: "TULSI-2M8P", members: [me] } };
  notes = [];
  episodes = [];
  talks = 0;
  return structuredClone(family);
}

export async function joinFamily(input: unknown) {
  await pause();
  const request = JoinFamilyRequest.parse(input);
  if (request.inviteCode !== mockFamily.family.inviteCode) {
    throw new ApiError("not_found", "That code did not match a family. Check it and try again.");
  }
  const me = member((input as { member: unknown }).member);
  family = { me, family: { ...family.family, members: [...family.family.members, me] } };
  return structuredClone(family);
}

export async function getFamily() {
  await pause(120);
  return structuredClone(family);
}

export async function addMember(input: unknown) {
  await pause();
  const request = AddMemberRequest.parse(input);
  const added = member(input, request.phoneConsent && request.phone !== undefined);
  family = { ...family, family: { ...family.family, members: [...family.family.members, added] } };
  return structuredClone(family);
}

export async function listNotes() {
  await pause(150);
  // A new note is written down a moment after it arrives.
  notes = notes.map((note) =>
    note.status === "uploaded" && Date.now() - Date.parse(note.createdAt) > 4000
      ? { ...note, status: "ready", transcript: "A new note from today.", languageCode: family.me.language }
      : note,
  );
  return { notes: structuredClone(notes) };
}

export async function sendNote({ durationMs }: NoteUpload) {
  await pause(900);
  const note: Note = {
    id: newId(), memberId: family.me.id, source: "recording", durationMs: Math.round(durationMs),
    status: "uploaded", error: null, transcript: null, transcriptEn: null, languageCode: null,
    isNew: true, needsCall: false, createdAt: new Date().toISOString(),
  };
  notes = [note, ...notes];
  return { note };
}

export async function dictate() {
  await pause(900);
  return { text: "How does Dadi make her pickle?", languageCode: "en-IN" };
}

export async function sendLetter() {
  await pause(900);
  const note: Note = {
    id: newId(), memberId: family.me.id, source: "letter", durationMs: 0,
    status: "transcribing", error: null, transcript: null, transcriptEn: null, languageCode: null,
    isNew: true, needsCall: false, createdAt: new Date().toISOString(),
  };
  notes = [note, ...notes];
  return { note };
}

export async function checkLetter(noteId: string) {
  await pause();
  const found = notes.find((note) => note.id === noteId);
  if (!found) throw new ApiError("not_found", "That letter is gone. Refresh the page.");
  const text = "Two mangoes, one spoon of salt, and wait for three days of sun.";
  const note: Note = { ...found, status: "ready", transcript: text, transcriptEn: text, languageCode: "en-IN" };
  notes = notes.map((other) => (other.id === noteId ? note : other));
  return { note };
}

let wishes: Wish[] = [];

export async function listWishes() {
  await pause(150);
  return { enabled: true, wishes: structuredClone(wishes) };
}

export async function sendWish() {
  await pause(900);
  const wish: Wish = {
    id: newId(), memberId: family.me.id, status: "dubbing", error: null, originalUrl: null, dubbedUrl: null,
    createdAt: new Date().toISOString(),
  };
  wishes = [wish, ...wishes];
  return { wish };
}

export async function checkWish(wishId: string) {
  await pause();
  const found = wishes.find((wish) => wish.id === wishId);
  if (!found) throw new ApiError("not_found", "That wish is gone. Refresh the page.");
  const wish: Wish = { ...found, status: "ready" };
  wishes = wishes.map((other) => (other.id === wishId ? wish : other));
  return { wish };
}

export async function deleteWish(wishId: string) {
  await pause();
  wishes = wishes.filter((wish) => wish.id !== wishId);
  return { enabled: true, wishes: structuredClone(wishes) };
}

export async function retryNote(noteId: string) {
  await pause(600);
  const found = notes.find((note) => note.id === noteId);
  if (!found) throw new ApiError("not_found", "That note is gone. Refresh the page.");
  const note: Note = { ...found, status: "ready", error: null, transcript: "Written down on the second try." };
  notes = notes.map((other) => (other.id === noteId ? note : other));
  return { note };
}

export async function deleteNote(noteId: string) {
  await pause();
  notes = notes.filter((note) => note.id !== noteId);
  return { notes: structuredClone(notes) };
}

function progressOf(id: string, language: Language): EpisodeProgress {
  const state = building.get(id);
  const done = state ? state.done : STEPS;
  const languages = state?.languages ?? (["hi-IN", "ta-IN", "en-IN"] as Language[]);
  const speaker = family.family.members[Math.min(done % 3, family.family.members.length - 1)]!;
  return {
    id,
    status: done >= STEPS ? "ready" : done === 0 ? "scripting" : "voicing",
    done,
    total: STEPS,
    failed: 0,
    // The listener's language is made first.
    readyLanguages: done >= STEPS ? [...new Set([...languages, language])] : done >= 4 ? [language] : [],
    message:
      done >= STEPS
        ? "Your show is ready."
        : done === 0
          ? "Writing what the host will say"
          : `Translating ${speaker.relation} into ${englishName(language)}`,
  };
}

export async function createEpisode(input: CreateEpisodeRequest) {
  await pause(500);
  const chosen = notes.filter((note) => note.status === "ready" && (input.noteIds?.includes(note.id) ?? note.isNew));
  if (chosen.length < 2) throw new ApiError("conflict", "Record at least two voice notes, then make the episode.");
  const id = newId();
  const languages = [...new Set(family.family.members.map((someone) => someone.language))];
  building.set(id, { done: 0, languages });
  episodes = [{ id, title: null, status: "scripting", createdAt: new Date().toISOString() }, ...episodes];
  notes = notes.map((note) => (chosen.includes(note) ? { ...note, isNew: false } : note));
  return { progress: progressOf(id, family.me.language) };
}

export async function advanceEpisode(episodeId: string, input: AdvanceEpisodeRequest) {
  await pause(700);
  const state = building.get(episodeId);
  if (state && state.done < STEPS) {
    state.done += 1;
    if (state.done === STEPS) {
      episodes = episodes.map((episode) =>
        episode.id === episodeId
          ? { ...episode, status: "ready", title: "Pickle, sambar and a mango tree" }
          : episode,
      );
    }
  }
  return { progress: progressOf(episodeId, input.language) };
}

export async function listEpisodes() {
  await pause(150);
  return { episodes: structuredClone(episodes) };
}

export async function getEpisode(episodeId: string, language: Language) {
  await pause(200);
  if (!episodes.some((episode) => episode.id === episodeId)) {
    throw new ApiError("not_found", "We could not find that episode. Go back to your family room.");
  }
  const progress = progressOf(episodeId, language);
  const { episode } = mockEpisode(language);
  const call = episode.call && { ...episode.call, phone: "+910000000000" };
  return { episode: { ...episode, id: episodeId, status: progress.status, call } };
}

export async function getTalks() {
  await pause(100);
  return { thisWeek: talks };
}

export async function addTalk(input: TalkRequest) {
  await pause();
  // Only a call to someone in this family counts.
  if (family.family.members.some((person) => person.id === input.memberId)) talks += 1;
  return { thisWeek: talks };
}

export async function getCalls() {
  await pause(150);
  calls = calls.map((call) => {
    const asked = call.asked + 1;
    return { ...call, asked, status: asked > 2 ? "completed" : "ringing" };
  });
  const unwell = typeof window !== "undefined" && window.sessionStorage.getItem("ghar.mock.alert");
  const dadi = mockFamily.family.members[0]!;
  return {
    enabled: true,
    calls: calls.map(({ id, memberId, status, createdAt }) => ({ id, memberId, status, createdAt })),
    alerts: unwell
      ? [{ callId: SAMPLE_EPISODE, memberId: dadi.id, name: dadi.name, phone: "+910000000000" }]
      : [],
  };
}

export async function placeCall(input: PlaceCallRequest) {
  await pause(600);
  const call = {
    id: newId(), memberId: input.memberId, status: "placing" as const,
    createdAt: new Date().toISOString(), asked: 0,
  };
  calls = [call, ...calls];
  return { call: { id: call.id, memberId: call.memberId, status: call.status, createdAt: call.createdAt } };
}

export async function askStory({ question }: StoryRequest) {
  await pause(900);
  const dadi = family.family.members[0]!;
  if (!/pickle|achar|mango|अचार|ஊறுகாய்/i.test(question)) {
    return { found: false, answer: "Nobody has spoken about that yet.", sources: [], askMemberId: dadi.id };
  }
  const note = mockNotes.notes[0]!;
  return {
    found: true,
    answer: `${dadi.relation} made mango pickle the way your grandfather liked it.`,
    sources: [{
      noteId: note.id, memberId: note.memberId, speakerName: dadi.name,
      text: note.transcript ?? "", audioUrl: null, createdAt: hoursAgo(5),
    }],
    askMemberId: null,
  };
}

export async function suggestQuestion({ memberId }: QuestionRequest) {
  await pause(500);
  const someone = family.family.members.find((person) => person.id === memberId);
  return { question: `${someone?.relation ?? "Ji"}, what was your favourite food when you were a child?` };
}
