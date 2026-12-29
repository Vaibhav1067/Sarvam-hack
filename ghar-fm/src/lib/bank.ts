/** Supabase, where locked rows are kept. Everything that leaves through here is already locked. */
import { lock, newId, unlock, type Family, type Random } from "./vault";

/** Made to be public. On its own it opens nothing: every function asks for the family's token. Your own copy can have its own storage. */
const URL = process.env.EXPO_PUBLIC_SUPABASE_URL || "https://yandzqcsaxnrnlqjdkwx.supabase.co";
const PUBLISHABLE = process.env.EXPO_PUBLIC_SUPABASE_KEY || "sb_publishable_M9GLqjy1qMbR_lMZqubGKQ_gSW4v7WG";

export type Kind = "note" | "member" | "show";
type Row = { id: string; body: string; created_at: string };

async function call<T>(name: string, args: Record<string, unknown>): Promise<T> {
  const response = await fetch(`${URL}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: PUBLISHABLE, "content-type": "application/json" },
    body: JSON.stringify(args),
  });
  if (!response.ok) throw new Error(`Storage answered ${response.status}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
const who = ({ id, token }: Pick<Family, "id" | "token">) => ({ p_family: id, p_token: token });

export const createFamily = (family: Family) => call<void>("family_create", who(family));
export const isFamily = (family: Pick<Family, "id" | "token">) => call<boolean>("family_ok", who(family));

/** Locks the value on this device, then stores it. Returns its id and exactly what was stored. */
export async function put(family: Family, kind: Kind, value: unknown, random: Random): Promise<{ id: string; body: string }> {
  const id = newId(random), body = lock(family, kind, id, value, random);
  await call<void>("sealed_put", { ...who(family), p_id: id, p_kind: kind, p_body: body });
  return { id, body };
}

/** Newest first. A row that does not open is left out: it was not made by this family. */
export async function list<T>(family: Family, kind: Kind): Promise<(T & { id: string; made: string })[]> {
  const rows = await call<Row[]>("sealed_list", { ...who(family), p_kind: kind });
  return rows.flatMap((row) => {
    try {
      return [{ ...unlock<T>(family, kind, row.id, row.body), id: row.id, made: row.created_at }];
    } catch {
      return [];
    }
  });
}

/** The newest row exactly as we hold it, for the privacy screen. */
export async function raw(family: Family, kind: Kind): Promise<string | null> {
  const rows = await call<Row[]>("sealed_list", { ...who(family), p_kind: kind });
  return rows[0]?.body ?? null;
}

export const remove = (family: Family, id: string) => call<void>("sealed_delete", { ...who(family), p_id: id });
