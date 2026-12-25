import type { PGlite } from "@electric-sql/pglite";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDatabase, resetDatabase } from "../../scripts/offline/database";

let db: PGlite;
beforeAll(async () => {
  db = await createDatabase();
}, 60_000);
beforeEach(() => resetDatabase(db));

const TABLES = [
  "families", "members", "notes", "episodes", "episode_notes",
  "episode_segments", "calls", "ai_cache", "usage_log",
];

async function seedFamily(code: string) {
  const family = await db.query<{ id: string }>(
    "insert into families (name, invite_code) values ('Test', $1) returning id", [code],
  );
  const familyId = family.rows[0]!.id;
  const member = await db.query<{ id: string }>(
    `insert into members (family_id, name, relation, language, voice_gender)
     values ($1, 'Asha', 'Dadi', 'hi-IN', 'female') returning id`, [familyId],
  );
  return { familyId, memberId: member.rows[0]!.id };
}

async function seedEpisode(familyId: string) {
  const { rows } = await db.query<{ id: string }>(
    "insert into episodes (family_id, status) values ($1, 'voicing') returning id", [familyId],
  );
  return rows[0]!.id;
}

async function seedSegment(episodeId: string, language: string, position: number, status = "pending") {
  const { rows } = await db.query<{ id: string }>(
    `insert into episode_segments (episode_id, language, position, kind, text, status)
     values ($1, $2, $3, 'host', 'Hello', $4) returning id`, [episodeId, language, position, status],
  );
  return rows[0]!.id;
}

describe("row level security", () => {
  it("is on for every public table and has no public policies", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind = 'r'`,
    );
    const names = rows.map((r) => r.relname);
    for (const table of TABLES) expect(names).toContain(table);
    expect(rows.filter((r) => !r.relrowsecurity)).toEqual([]);
    const policies = await db.query("select * from pg_policies where schemaname = 'public'");
    expect(policies.rows).toEqual([]);
  });

  it("does not let the public roles read a table", async () => {
    await seedFamily("AAAA");
    await db.exec("set role anon");
    await expect(db.query("select * from families")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });

  it("does not let the public roles run our functions", async () => {
    await db.exec("set role anon");
    await expect(db.query("select credits_used_since(now())")).rejects.toThrow(/permission denied/);
    await db.exec("reset role");
  });
});

describe("integrity rules", () => {
  it("refuses a note whose member belongs to another family", async () => {
    const a = await seedFamily("AAAA");
    const b = await seedFamily("BBBB");
    await expect(
      db.query(
        `insert into notes (family_id, member_id, source, duration_ms, status)
         values ($1, $2, 'recording', 1000, 'uploaded')`, [a.familyId, b.memberId],
      ),
    ).rejects.toThrow(/foreign key/);
  });

  it("allows only one unfinished episode per family", async () => {
    const { familyId } = await seedFamily("AAAA");
    await seedEpisode(familyId);
    await expect(seedEpisode(familyId)).rejects.toThrow(/unique/);
    await db.query("update episodes set status = 'ready'");
    await expect(seedEpisode(familyId)).resolves.toBeTruthy();
  });
});

describe("claim_segment", () => {
  const claim = (episodeId: string, language: string) =>
    db.query<{ id: string; language: string; status: string; attempts: number }>(
      "select * from claim_segment($1, $2, 90, 2)", [episodeId, language],
    );

  it("hands out the listener's language first, then the rest in order", async () => {
    const { familyId } = await seedFamily("AAAA");
    const episode = await seedEpisode(familyId);
    await seedSegment(episode, "en-IN", 0);
    await seedSegment(episode, "ta-IN", 1);
    await seedSegment(episode, "ta-IN", 0);
    const first = (await claim(episode, "ta-IN")).rows[0]!;
    const second = (await claim(episode, "ta-IN")).rows[0]!;
    const third = (await claim(episode, "ta-IN")).rows[0]!;
    expect([first.language, second.language, third.language]).toEqual(["ta-IN", "ta-IN", "en-IN"]);
    expect(first.status).toBe("working");
    expect(first.attempts).toBe(1);
  });

  it("never gives the same segment to two callers", async () => {
    const { familyId } = await seedFamily("AAAA");
    const episode = await seedEpisode(familyId);
    await seedSegment(episode, "hi-IN", 0);
    expect((await claim(episode, "hi-IN")).rows).toHaveLength(1);
    expect((await claim(episode, "hi-IN")).rows).toHaveLength(0);
  });

  it("takes back a segment whose worker disappeared", async () => {
    const { familyId } = await seedFamily("AAAA");
    const episode = await seedEpisode(familyId);
    await seedSegment(episode, "hi-IN", 0);
    await claim(episode, "hi-IN");
    await db.query("update episode_segments set claimed_at = now() - interval '5 minutes'");
    expect((await claim(episode, "hi-IN")).rows).toHaveLength(1);
  });

  it("gives up on a segment after the allowed number of attempts", async () => {
    const { familyId } = await seedFamily("AAAA");
    const episode = await seedEpisode(familyId);
    await seedSegment(episode, "hi-IN", 0);
    await db.query("update episode_segments set attempts = 2, status = 'failed'");
    expect((await claim(episode, "hi-IN")).rows).toHaveLength(0);
  });
});

describe("claim_script", () => {
  it("lets one caller write the script at a time", async () => {
    const { familyId } = await seedFamily("AAAA");
    const episode = await seedEpisode(familyId);
    await db.query("update episodes set status = 'scripting'");
    const claim = () => db.query("select * from claim_script($1, 90)", [episode]);
    expect((await claim()).rows).toHaveLength(1);
    expect((await claim()).rows).toHaveLength(0);
    await db.query("update episodes set claimed_at = now() - interval '5 minutes'");
    expect((await claim()).rows).toHaveLength(1);
  });
});

describe("hit_rate_limit", () => {
  const hit = async (key: string, limit: number) =>
    (await db.query<{ ok: boolean }>("select hit_rate_limit($1, 3600, $2) as ok", [key, limit])).rows[0]!.ok;

  it("allows up to the limit, then refuses, per key", async () => {
    expect([await hit("a", 2), await hit("a", 2), await hit("a", 2)]).toEqual([true, true, false]);
    expect(await hit("b", 2)).toBe(true);
  });
});

describe("credits_used_since", () => {
  it("adds up estimates after the given time", async () => {
    await db.exec(`
      insert into usage_log (product, units, estimated_credits, created_at) values
        ('chat', 10, 1.5, now()), ('speak', 10, 2.25, now()), ('speak', 10, 99, now() - interval '2 days')`);
    const { rows } = await db.query<{ used: string }>(
      "select credits_used_since(now() - interval '1 day') as used",
    );
    expect(Number(rows[0]!.used)).toBe(3.75);
  });
});
