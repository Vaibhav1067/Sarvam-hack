import "server-only";
import { createClient, type PostgrestError, type SupabaseClient } from "@supabase/supabase-js";
import { requireEnv } from "../env";

let cached: { url: string; client: SupabaseClient } | null = null;

/** The database, with the service role. Only server code can reach this file. */
export function db(): SupabaseClient {
  const url = requireEnv("SUPABASE_URL");
  if (cached?.url !== url) {
    const client = createClient(url, requireEnv("SUPABASE_SERVICE_ROLE_KEY"), {
      auth: { persistSession: false, autoRefreshToken: false },
      // Looked up on every call, and never cached by Next.js.
      global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
    });
    cached = { url, client };
  }
  return cached.client;
}

export class DatabaseError extends Error {
  constructor(readonly code: string, message: string) {
    super(message);
    this.name = "DatabaseError";
  }
  /** A unique rule was broken: someone else did the same thing first. */
  get isDuplicate() {
    return this.code === "23505";
  }
}

/** Returns the data, or throws. Supabase reports problems instead of throwing them. */
export function unwrap<T>(result: { data: T; error: null } | { data: null; error: PostgrestError }): T {
  if (result.error) throw new DatabaseError(result.error.code, result.error.message);
  return result.data;
}
