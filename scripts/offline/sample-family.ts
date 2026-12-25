import type { PGlite } from "@electric-sql/pglite";
import type { FakeSupabase } from "./fake-supabase";
import { toneWav } from "./tone";

/** Join with this code to see an app that is already in use. */
export const SAMPLE_CODE = "MANGO-SAMPLE22";

/** Invented people. Their "voices" are tones. */
const PEOPLE = [
  {
    name: "Asha", relation: "Dadi", language: "hi-IN", gender: "female", pitch: 210, seconds: 9,
    said: "आज मैंने आम का अचार डाला है। घर में बहुत अच्छी खुशबू आ रही है।",
    english: "Today I made mango pickle. The whole house smells wonderful.",
  },
  {
    name: "Kavin", relation: "Grandson", language: "ta-IN", gender: "male", pitch: 125, seconds: 7,
    said: "இன்று நான் முதல் முறையாக சாம்பார் செய்தேன். கொஞ்சம் உப்பு அதிகம்.",
    english: "Today I made sambar for the first time. It was a little too salty.",
  },
  {
    name: "Meera", relation: "Bua", language: "en-IN", gender: "female", pitch: 230, seconds: 8,
    said: "The mango tree outside my window has flowered. It made me think of our old courtyard.",
    english: "The mango tree outside my window has flowered. It made me think of our old courtyard.",
  },
];

export async function addSampleFamily(db: PGlite, supabase: FakeSupabase): Promise<void> {
  const family = await db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Rao', $1) returning id", [SAMPLE_CODE]);
  const familyId = family.rows[0]!.id;
  for (const p of PEOPLE) {
    const member = await db.query<{ id: string }>(
      `insert into members (family_id, name, relation, language, voice_gender)
       values ($1, $2, $3, $4, $5) returning id`, [familyId, p.name, p.relation, p.language, p.gender]);
    const path = `notes/${familyId}/${p.name.toLowerCase()}.wav`;
    supabase.files.set(`ghar-audio/${path}`, { bytes: new Uint8Array(toneWav(p.seconds, p.pitch)), contentType: "audio/wav" });
    await db.query(
      `insert into notes (family_id, member_id, source, status, audio_path, duration_ms, transcript, transcript_en, language_code)
       values ($1, $2, 'recording', 'ready', $3, $4, $5, $6, $7)`,
      [familyId, member.rows[0]!.id, path, p.seconds * 1000, p.said, p.english, p.language]);
  }
}
