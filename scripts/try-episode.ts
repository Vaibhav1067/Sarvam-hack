/**
 * One real episode from local recordings, one speaker for each file, using our own library
 * code and the same steps as the app.
 *
 *   npm run try-episode -- a.m4a b.m4a c.m4a [--listen=en-IN,te-IN] [--offline]
 */
import { randomUUID } from "node:crypto";
import { Language, LANGUAGES, MAX_EPISODE_NOTES, MIN_EPISODE_NOTES } from "../src/lib/contract";
import { insertFamily, insertMember, type MemberRow } from "../src/lib/db/families";
import { insertNote } from "../src/lib/db/notes";
import { getAudio, putAudio } from "../src/lib/db/storage";
import { listSegments } from "../src/lib/db/episodes";
import { advanceEpisode } from "../src/lib/episode/advance";
import { createEpisode } from "../src/lib/episode/create";
import { readEpisode } from "../src/lib/episode/read";
import type { Script } from "../src/lib/episode/script";
import { processNote } from "../src/lib/server/notes";
import { printCredits, readRecording, saveAudio, startInProcess, stop } from "./offline/in-process";

const USAGE = `Usage: npm run try-episode -- a.m4a b.m4a [...up to ${MAX_EPISODE_NOTES}] [--listen=en-IN,te-IN] [--offline]
Languages: ${LANGUAGES.join(", ")}`;

/** Invented people, in the order of the files. */
const SPEAKERS = [
  { name: "Asha", relation: "Dadi", voiceGender: "female" },
  { name: "Ravi", relation: "Appa", voiceGender: "male" },
  { name: "Meera", relation: "Chithi", voiceGender: "female" },
  { name: "Kavin", relation: "Anna", voiceGender: "male" },
  { name: "Lata", relation: "Nani", voiceGender: "female" },
  { name: "Arjun", relation: "Mama", voiceGender: "male" },
] as const;

function readArguments() {
  const args = process.argv.slice(2);
  const files = args.filter((arg) => !arg.startsWith("--"));
  if (files.length < MIN_EPISODE_NOTES || files.length > MAX_EPISODE_NOTES) stop(USAGE);
  const listen = args.find((arg) => arg.startsWith("--listen="))?.slice("--listen=".length).split(",") ?? [];
  const listeners = listen.map((code) => Language.safeParse(code).data ?? stop(USAGE));
  return { files, listeners };
}

/** Stores a recording as the app does, and gives its speaker the language that was heard. */
async function addNote(familyId: string, file: string, speaker: MemberRow) {
  const { bytes, type, durationMs } = readRecording(file);
  const id = randomUUID();
  const path = `notes/${familyId}/${id}.${type.extension}`;
  await putAudio(path, bytes, type.contentType);
  const stored = await insertNote({
    id, family_id: familyId, member_id: speaker.id, source: "recording",
    audio_path: path, duration_ms: durationMs, status: "transcribing",
  });
  const note = await processNote(stored, speaker, bytes, type.contentType);
  if (note.status !== "ready") stop(`${file}: ${note.error}`);
  console.log(`${speaker.relation} (${note.language_code}): ${note.transcript}`);
  return note;
}

/** The show as the writer wrote it, in English. */
async function printScript(db: Awaited<ReturnType<typeof startInProcess>>["db"], episodeId: string) {
  const { rows } = await db.query<{ script: Script }>("select script from episodes where id = $1", [episodeId]);
  const script = rows[0]!.script;
  console.log(`\nScript: ${script.title}`);
  console.log(`  Host:  ${script.intro}`);
  for (const [index, item] of script.items.entries()) console.log(`  Note ${index + 1}: ${item.hostLines.join(" ")}`);
  console.log(`  Host:  ${script.outro}`);
  console.log(`  Call:  ${script.callReason}`);
}

async function main() {
  const { files, listeners } = readArguments();
  const { db } = await startInProcess();
  const family = await insertFamily("Try");

  const speakers: MemberRow[] = [];
  for (const [index, file] of files.entries()) {
    const speaker = await insertMember(family.id, { ...SPEAKERS[index]!, language: "hi-IN" });
    const note = await addNote(family.id, file, speaker);
    const heard = Language.safeParse(note.language_code).data ?? speaker.language;
    await db.query("update members set language = $1 where id = $2", [heard, speaker.id]);
    speakers.push({ ...speaker, language: heard });
  }
  for (const language of listeners) {
    await insertMember(family.id, { name: "Listener", relation: "Listener", language, voiceGender: "female" });
  }

  const me = speakers[0]!;
  let { progress } = await createEpisode(me);
  console.log("\nMaking the episode");
  while (progress.status === "scripting" || progress.status === "voicing") {
    progress = await advanceEpisode(me, progress.id, { language: me.language });
    console.log(`  ${progress.done}/${progress.total || "?"}  ${progress.message}`);
  }

  await printScript(db, progress.id);

  const { languages } = await readEpisode(me, progress.id, null);
  console.log(`\nStatus: ${progress.status}. Languages: ${languages.join(", ")}`);
  const stored = await listSegments(progress.id);
  for (const language of languages) {
    const episode = await readEpisode(me, progress.id, language);
    console.log(`\n${language}: ${episode.title}`);
    for (const segment of episode.segments) {
      const clip = segment.endMs ? `, first ${segment.endMs / 1_000} s` : "";
      console.log(`  ${segment.position}. ${segment.kind} - ${segment.speakerName} (${segment.audioLanguage}${clip})`);
      console.log(`     ${segment.text.replace(/\n/g, " ")}`);
      const row = stored.find((s) => s.id === segment.id)!;
      if (!segment.audioUrl || !row.audio_path) {
        console.log(`     no audio: ${row.error ?? row.status}`);
        continue;
      }
      const name = `try-episode/${language}/${String(segment.position).padStart(2, "0")}-${segment.kind}`;
      console.log(`     ${saveAudio(name, await getAudio(row.audio_path))}`);
    }
    if (episode.call) console.log(`  Call ${episode.call.name}: ${episode.call.reason}`);
  }

  await printCredits(db);
}

main().catch((error: unknown) => stop(error instanceof Error ? `${error.name}: ${error.message}` : "Failed."));
