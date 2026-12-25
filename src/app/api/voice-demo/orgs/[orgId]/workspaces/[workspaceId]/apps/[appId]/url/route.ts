/**
 * The one request the browser SDK makes through us: a short-lived signed address for a
 * voice session. The server adds the key, for our own agent only. The browser then talks to
 * Sarvam directly, without any key.
 */
import { z } from "zod";
import { askVoice, VoiceError } from "@/lib/phone/client";
import { agentSettings } from "@/lib/phone/config";
import { ApiProblem, notFound, route } from "@/lib/server/http";
import { addressOf, limit } from "@/lib/server/limits";

const SignedAddress = z.object({ url: z.string(), reference_id: z.string() });

export const GET = route(async (request, { orgId, workspaceId, appId }) => {
  const settings = agentSettings();
  if (!settings) throw new ApiProblem("unavailable", "The browser demo is not set up yet.");
  const isOurs = orgId === settings.orgId && workspaceId === settings.workspaceId && appId === settings.appId;
  if (!isOurs || new URL(request.url).searchParams.get("interaction_type") !== "call") throw notFound("page");

  await limit("demoCallByAddress", addressOf(request));
  await limit("demoCallByApp", "all");

  // Built from our settings. Nothing the browser sent goes to Sarvam.
  const query = new URLSearchParams({ interaction_type: "call" });
  if (settings.appVersion) query.set("version", String(settings.appVersion));
  const path = `orgs/${encodeURIComponent(settings.orgId)}/workspaces/${encodeURIComponent(settings.workspaceId)}/apps/${encodeURIComponent(settings.appId)}/url`;
  try {
    const signed = await askVoice(settings, `/api/app-runtime/${path}?${query}`, SignedAddress);
    return Response.json(signed, { headers: { "cache-control": "no-store" } });
  } catch (error) {
    if (!(error instanceof VoiceError)) throw error;
    console.error(`Browser demo: ${error.message}`);
    throw new ApiProblem("unavailable", "The demo call is not available right now. Please try again in a little while.");
  }
});
