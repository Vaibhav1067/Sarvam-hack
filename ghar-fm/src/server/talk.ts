/**
 * The host as somebody to talk to: an agent made in Sarvam Voice Agents. The browser speaks with Sarvam directly, over an
 * address that works once and for a short time. We only ask for that address, so the key stays here.
 */
import { Refused } from "./sarvam";

const read = (name: string) => process.env[name]?.trim() ?? "";

export async function openTalk(): Promise<{ url: string; reference_id: string }> {
  // Voice Agents have a key of their own. The one for speech does not open them.
  const key = read("SARVAM_VOICE_AGENT_API_KEY"), place = ["SARVAM_ORG_ID", "SARVAM_WORKSPACE_ID", "SARVAM_AGENT_ID"].map(read);
  if (!key || place.some((id) => !id)) throw new Refused("The host cannot talk yet. You can still record a note.", 503);
  const [org, workspace, agent] = place.map(encodeURIComponent);
  let response: Response;
  try {
    response = await fetch(`https://apps.sarvam.ai/api/app-runtime/orgs/${org}/workspaces/${workspace}/apps/${agent}/url?interaction_type=call`, {
      headers: { "x-api-key": key }, cache: "no-store", signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new Refused("The host did not pick up. Please try again.", 504);
  }
  if (!response.ok) {
    console.warn(`sarvam voice-agents ${response.status}`);
    throw new Refused(response.status === 402 ? "The Sarvam account has no credits left." : response.status === 429 ? "The host is talking to others. Please try again in a minute." : "The host cannot talk right now. You can still record a note.", 503);
  }
  const { url, reference_id } = (await response.json()) as { url?: string; reference_id?: string };
  if (!url?.startsWith("wss://") || !reference_id) throw new Refused("The host did not pick up. Please try again.", 502);
  return { url, reference_id };
}
