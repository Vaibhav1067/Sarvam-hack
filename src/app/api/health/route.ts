import { db, unwrap } from "@/lib/db/client";
import { startOfDayIST } from "@/lib/sarvam/credits";

/** Never stored: the answer is only useful when it is fresh. */
export const dynamic = "force-dynamic";

const isSet = (name: string) => Boolean(process.env[name]?.trim());

/** What the phone agent needs besides its switch. */
const PHONE_SETTINGS = [
  "SARVAM_VOICE_AGENT_API_KEY", "SARVAM_ORG_ID", "SARVAM_WORKSPACE_ID", "SARVAM_AGENT_ID",
  "SARVAM_AGENT_VERSION", "SARVAM_CONNECTION_ID", "SARVAM_PHONE_NUMBER", "SARVAM_WEBHOOK_SECRET",
];

function phoneAgent(): "off" | "ready" | "incomplete" {
  if (process.env.PHONE_AGENT_ENABLED !== "true") return "off";
  return PHONE_SETTINGS.every(isSet) ? "ready" : "incomplete";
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
  return Response.json({ ok, checks, phoneAgent: phoneAgent() }, { status: ok ? 200 : 503 });
}
