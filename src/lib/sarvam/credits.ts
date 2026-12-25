import "server-only";
import { db, unwrap } from "../db/client";
import { dailyCreditLimit } from "../env";
import { SarvamError } from "./errors";
import type { Cost, Product } from "./prices";

const DAY_MS = 24 * 60 * 60 * 1_000;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1_000;

/** The last midnight in India. */
export function startOfDayIST(now = Date.now()): Date {
  return new Date(Math.floor((now + IST_OFFSET_MS) / DAY_MS) * DAY_MS - IST_OFFSET_MS);
}

/** Throws when today's estimates have passed DAILY_CREDIT_LIMIT. */
export async function checkCredits(): Promise<void> {
  const used = unwrap(await db().rpc("credits_used_since", { p_since: startOfDayIST().toISOString() }));
  if (Number(used) >= dailyCreditLimit()) throw new SarvamError("daily_limit");
}

export async function logUsage(product: Product, familyId: string | null, { units, credits }: Cost): Promise<void> {
  unwrap(await db().from("usage_log").insert({
    product, family_id: familyId, units, estimated_credits: Number(credits.toFixed(6)),
  }));
}
