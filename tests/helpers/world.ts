import type { PGlite } from "@electric-sql/pglite";
import { vi } from "vitest";
import { createDatabase, resetDatabase } from "../../scripts/offline/database";
import { createFakeSarvam, type FakeSarvam } from "../../scripts/offline/fake-sarvam";
import { createFakeSupabase, type FakeSupabase } from "../../scripts/offline/fake-supabase";

export type World = {
  db: PGlite;
  supabase: FakeSupabase;
  sarvam: FakeSarvam;
  /** Handlers for other hosts, such as the Voice Agents API. */
  hosts: Map<string, (request: Request) => Promise<Response>>;
  reset: () => Promise<void>;
};

/** Everything outside our own code, faked at the network edge. Any other address throws. */
export async function createWorld(): Promise<World> {
  const db = await createDatabase();
  const world: World = {
    db,
    supabase: createFakeSupabase(db),
    sarvam: createFakeSarvam(),
    hosts: new Map(),
    async reset() {
      await resetDatabase(db);
      world.supabase.files.clear();
      world.sarvam = createFakeSarvam();
      world.hosts.clear();
      vi.stubEnv("SUPABASE_URL", "https://project.supabase.test");
      vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-for-tests");
      vi.stubEnv("SARVAM_API_KEY", "sarvam-for-tests");
      vi.stubEnv("SESSION_SECRET", "test-secret-that-is-long-enough-for-hmac");
      vi.stubEnv("APP_URL", "https://ghar.test");
      vi.stubEnv("DAILY_CREDIT_LIMIT", "100");
      vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = new Request(input, init);
        const { host } = new URL(request.url);
        if (host === "project.supabase.test") return world.supabase.handle(request);
        if (host === "api.sarvam.ai") return world.sarvam.handle(request);
        const handler = world.hosts.get(host);
        if (handler) return handler(request);
        throw new Error(`A test tried to reach ${host}`);
      });
    },
  };
  return world;
}
