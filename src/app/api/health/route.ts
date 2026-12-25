import { db, unwrap } from "@/lib/db/client";
import { phoneSettings } from "@/lib/phone/config";
import { startOfDayIST } from "@/lib/sarvam/credits";
import { videoWishes } from "@/lib/sarvam/dub";

/** Never stored: the answer is only useful when it is fresh. */
export const dynamic = "force-dynamic";

const isSet = (name: string) => Boolean(process.env[name]?.trim());

function phoneAgent(): "off" | "ready" | "incomplete" {
  if (process.env.PHONE_AGENT_ENABLED?.trim() !== "true") return "off";
  return phoneSettings() ? "ready" : "incomplete";
}

/** One small query that only works when the address, the key and the migrations are right. */
async function isDatabaseReady(): Promise<boolean> {
  try {
    unwrap(await db().rpc("credits_used_since", { p_since: startOfDayIST().toISOString() }));
    return true;
  } catch {
    return false;
  }
}

/**
 * GET /api/health. Says which parts are set up, for the person who runs the app.
 * It shows only yes or no, never a value, and it spends no credits.
 */
export async function GET(): Promise<Response> {
  const checks = {
    database: await isDatabaseReady(),
    sarvamKey: isSet("SARVAM_API_KEY"),
    session: (process.env.SESSION_SECRET ?? "").length >= 32,
    appUrl: /^https?:\/\/[^/]+$/.test(process.env.APP_URL ?? ""),
  };
  const ok = Object.values(checks).every(Boolean);
  return Response.json(
    { ok, checks, phoneAgent: phoneAgent(), videoWishes: videoWishes() },
    { status: ok ? 200 : 503 },
  );
}
