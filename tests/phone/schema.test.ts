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

describe("claim_call", () => {
  const claim = (familyId: string, member: string, by: string) =>
    db.query<{ id: string; status: string }>("select * from claim_call($1, $2, $3, 72000)", [familyId, member, by]);

  it("writes down one call, and no second one within 20 hours", async () => {
    const a = await seed("AAAA");
    expect((await claim(a.familyId, a.asha, a.kavin)).rows).toMatchObject([{ status: "placing" }]);
    expect((await claim(a.familyId, a.asha, a.kavin)).rows).toEqual([]);
    expect((await claim(a.familyId, a.kavin, a.asha)).rows).toHaveLength(1);
    await db.query("update calls set created_at = now() - interval '21 hours'");
    expect((await claim(a.familyId, a.asha, a.kavin)).rows).toHaveLength(1);
  });

  it("does not count a call that failed before Sarvam accepted it", async () => {
    const a = await seed("AAAA");
    await claim(a.familyId, a.asha, a.kavin);
    await db.query("update calls set status = 'failed'");
    expect((await claim(a.familyId, a.asha, a.kavin)).rows).toHaveLength(1);
    await db.query("update calls set status = 'failed', attempt_id = id::text");
    expect((await claim(a.familyId, a.asha, a.kavin)).rows).toEqual([]);
  });

  it("is only for the server", async () => {
    await db.exec("set role anon");
    await expect(db.query("select * from claim_call($1, $1, $1, 1)", ["6f9619ff-8b86-4d01-b42d-00c04fc964ff"]))
      .rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });
});

describe("claim_call_result", () => {
  const claim = (callId: string) => db.query("select * from claim_call_result($1, 120)", [callId]);
  async function seedCall() {
    const a = await seed("AAAA");
    const { rows } = await db.query<{ id: string }>(
      "insert into calls (family_id, member_id, status) values ($1, $2, 'ringing') returning id", [a.familyId, a.asha],
    );
    return rows[0]!.id;
  }

  it("lets one delivery work on a call at a time", async () => {
    const id = await seedCall();
    expect((await claim(id)).rows).toHaveLength(1);
    expect((await claim(id)).rows).toEqual([]);
  });

  it("hands the call out again after a release, or when a delivery died", async () => {
    const id = await seedCall();
    await claim(id);
    await db.query("update calls set result_claimed_at = null");
    expect((await claim(id)).rows).toHaveLength(1);
    await db.query("update calls set result_claimed_at = now() - interval '5 minutes'");
    expect((await claim(id)).rows).toHaveLength(1);
  });

  it("never hands out a call whose result is saved", async () => {
    const id = await seedCall();
    await db.query("update calls set result_saved_at = now()");
    expect((await claim(id)).rows).toEqual([]);
  });

  it("is only for the server", async () => {
    await db.exec("set role anon");
    await expect(claim("6f9619ff-8b86-4d01-b42d-00c04fc964ff")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });
});

describe("record_talk", () => {
  const record = async (familyId: string, caller: string, called: string) =>
    (await db.query<{ counted: boolean }>(
      "select record_talk($1, $2, $3, null, 600) as counted", [familyId, caller, called],
    )).rows[0]!.counted;

  it("counts two taps within 10 minutes for the same person once", async () => {
    const a = await seed("AAAA");
    expect(await record(a.familyId, a.kavin, a.asha)).toBe(true);
    expect(await record(a.familyId, a.kavin, a.asha)).toBe(false);
    expect(await record(a.familyId, a.asha, a.kavin)).toBe(true);
    await db.query("update family_talks set created_at = now() - interval '11 minutes'");
    expect(await record(a.familyId, a.kavin, a.asha)).toBe(true);
  });

  it("counts a new call made after the phone agent raised a worry", async () => {
    const a = await seed("AAAA");
    await record(a.familyId, a.kavin, a.asha);
    await db.query("update family_talks set created_at = now() - interval '5 minutes'");
    await db.query(
      `insert into calls (family_id, member_id, status, needs_family_call, result_saved_at)
       values ($1, $2, 'completed', true, now() - interval '1 minute')`, [a.familyId, a.asha],
    );
    expect(await record(a.familyId, a.kavin, a.asha)).toBe(true);
    expect(await record(a.familyId, a.kavin, a.asha)).toBe(false);
  });

  it("is only for the server", async () => {
    await db.exec("set role anon");
    await expect(record("6f9619ff-8b86-4d01-b42d-00c04fc964ff", "6f9619ff-8b86-4d01-b42d-00c04fc964ff", "6f9619ff-8b86-4d01-b42d-00c04fc964ff"))
      .rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });
});

describe("deleting a phone note", () => {
  it("also forgets the words kept with its call", async () => {
    const a = await seed("AAAA");
    const callId = (await db.query<{ id: string }>(
      `insert into calls (family_id, member_id, status, transcript) values ($1, $2, 'completed', '["a story"]') returning id`,
      [a.familyId, a.asha],
    )).rows[0]!.id;
    await db.query(
      "insert into notes (id, family_id, member_id, source, status) values ($1, $2, $3, 'phone', 'ready')",
      [callId, a.familyId, a.asha],
    );
    await db.query("delete from notes where id = $1", [callId]);
    expect((await db.query("select status, transcript from calls")).rows)
      .toEqual([{ status: "completed", transcript: null }]);
  });
});
