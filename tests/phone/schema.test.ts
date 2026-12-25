import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDatabase, resetDatabase } from "../../scripts/offline/database";

let db: PGlite;
beforeAll(async () => { db = await createDatabase(); }, 60_000);
beforeEach(() => resetDatabase(db));

async function seed(code: string) {
  const family = await db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Test', $1) returning id", [code],
  );
  const familyId = family.rows[0]!.id;
  const add = async (name: string) => (await db.query<{ id: string }>(
    `insert into members (family_id, name, relation, language, voice_gender)
     values ($1, $2, 'Dadi', 'hi-IN', 'female') returning id`, [familyId, name],
  )).rows[0]!.id;
  return { familyId, asha: await add("Asha"), kavin: await add("Kavin") };
}

const insertTalk = (familyId: string, caller: string, called: string, episodeId: string | null = null) =>
  db.query(
    "insert into family_talks (family_id, member_id, called_member_id, episode_id) values ($1, $2, $3, $4)",
    [familyId, caller, called, episodeId],
  );

describe("family_talks", () => {
  it("is closed to the browser like every other table", async () => {
    const { rows } = await db.query<{ relrowsecurity: boolean }>(
      "select relrowsecurity from pg_class where oid = 'family_talks'::regclass",
    );
    expect(rows).toEqual([{ relrowsecurity: true }]);
    expect((await db.query("select * from pg_policies where tablename = 'family_talks'")).rows).toEqual([]);
    await db.exec("set role anon");
    await expect(db.query("select * from family_talks")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });

  it("refuses a caller or a called person from another family", async () => {
    const a = await seed("AAAA");
    const b = await seed("BBBB");
    await expect(insertTalk(a.familyId, b.kavin, a.asha)).rejects.toThrow(/foreign key/);
    await expect(insertTalk(a.familyId, a.kavin, b.asha)).rejects.toThrow(/foreign key/);
  });

  it("keeps the talk when its episode is deleted", async () => {
    const a = await seed("AAAA");
    const episode = (await db.query<{ id: string }>(
      "insert into episodes (family_id, status) values ($1, 'ready') returning id", [a.familyId],
    )).rows[0]!.id;
    await insertTalk(a.familyId, a.kavin, a.asha, episode);
    await db.query("delete from episodes");
    expect((await db.query("select episode_id from family_talks")).rows).toEqual([{ episode_id: null }]);
  });
});
