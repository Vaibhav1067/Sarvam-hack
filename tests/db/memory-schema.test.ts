import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, describe, expect, it } from "vitest";
import { createDatabase } from "../../scripts/offline/database";

let db: PGlite;
beforeAll(async () => { db = await createDatabase(); }, 60_000);

describe("every function we add", () => {
  it("is closed to the public roles", async () => {
    const { rows } = await db.query<{ name: string }>(`
      select p.proname as name from pg_proc p
      where p.pronamespace = 'public'::regnamespace
        and (has_function_privilege('anon', p.oid, 'execute')
          or has_function_privilege('authenticated', p.oid, 'execute'))`);
    expect(rows).toEqual([]);
  });

  it("can be used by the server", async () => {
    const { rows } = await db.query<{ name: string }>(`
      select p.proname as name from pg_proc p
      where p.pronamespace = 'public'::regnamespace and not has_function_privilege('service_role', p.oid, 'execute')`);
    expect(rows).toEqual([]);
  });
});

describe("search_notes", () => {
  it("finds notes that share any word of the question, best first, in one family only", async () => {
    const family = async (code: string) => {
      const f = await db.query<{ id: string }>("insert into families (name, invite_code) values ('T', $1) returning id", [code]);
      const m = await db.query<{ id: string }>(
        `insert into members (family_id, name, relation, language, voice_gender)
         values ($1, 'Asha', 'Dadi', 'hi-IN', 'female') returning id`, [f.rows[0]!.id]);
      return { family: f.rows[0]!.id, member: m.rows[0]!.id };
    };
    const add = (who: { family: string; member: string }, english: string) => db.query(
      `insert into notes (family_id, member_id, source, status, transcript_en) values ($1, $2, 'recording', 'ready', $3)`,
      [who.family, who.member, english]);
    const rao = await family("A");
    const iyer = await family("B");
    await add(rao, "I met your grandfather at a wedding in Jaipur. The wedding lasted a week.");
    await add(rao, "Today I made mango pickle.");
    await add(rao, "It rained during my brother's wedding.");
    await add(iyer, "Our wedding was in Madurai.");
    const { rows } = await db.query<{ transcript_en: string }>(
      "select * from search_notes($1, 'How was the wedding in Jaipur?', 5)", [rao.family]);
    expect(rows.map((r) => r.transcript_en)).toEqual([
      "I met your grandfather at a wedding in Jaipur. The wedding lasted a week.",
      "It rained during my brother's wedding.",
    ]);
  });

  it("returns nothing for a question without searchable words", async () => {
    const { rows } = await db.query("select * from search_notes(gen_random_uuid(), 'what is it?', 5)");
    expect(rows).toEqual([]);
  });
});
