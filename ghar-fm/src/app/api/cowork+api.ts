/** The door for Sarvam Cowork: a small MCP server over HTTP. It remembers nothing between two requests. */
import { familyOf, toolNamed, tools } from "../../server/cowork";
import { pace } from "../../server/door";
import { Refused } from "../../server/sarvam";

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const MOST = 20_000;

type Call = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Record<string, unknown> };
const reply = (body: unknown, status = 200, headers: Record<string, string> = {}) => Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });
const failed = (id: Call["id"], code: number, message: string, status = 200, headers?: Record<string, string>) => reply({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, status, headers);

async function answer({ method, params = {} }: Call): Promise<unknown> {
  if (method === "initialize") {
    const asked = String(params.protocolVersion);
    return {
      protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0], capabilities: { tools: {} },
      serverInfo: { name: "ghar-fm", title: "Ghar FM", version: "1.0.0" },
      instructions: "Ghar FM helps families call each other. Prepare a call with plan_family_call, then offer to put it in the user's calendar at a time when they are free. You cannot see the family's recordings, so never guess what somebody said.",
    };
  }
  if (method === "ping") return {};
  if (method === "tools/list") return { tools: tools() };
  if (method === "tools/call") {
    const tool = toolNamed(params.name);
    if (!tool) return undefined;
    try {
      const made = await tool.work((params.arguments ?? {}) as Record<string, unknown>);
      return { content: [{ type: "text", text: JSON.stringify(made, null, 1) }], structuredContent: made };
    } catch (error) {
      // The agent reads this and can try again. Anything we did not word ourselves stays with us.
      if (!(error instanceof Refused)) console.error("cowork tool failed:", error instanceof Error ? error.name : "unknown");
      return { isError: true, content: [{ type: "text", text: error instanceof Refused ? error.message : "Something went wrong on our side. Please try again." }] };
    }
  }
  return undefined;
}

export async function POST(request: Request) {
  try {
    const key = /^Bearer\s+(.+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? request.headers.get("x-api-key") ?? "", family = familyOf(key);
    if (!family) return failed(null, -32001, "Copy the Cowork key from Ghar FM, under Profile and settings.", 401, { "www-authenticate": "Bearer" });
    pace(`cowork/${family}`, 20);
    const body = await request.text();
    if (body.length > MOST) return failed(null, -32600, "That is too long.", 413);
    let call: Call;
    try { call = JSON.parse(body) as Call; } catch { return failed(null, -32700, "That is not JSON.", 400); }
    if (!call || Array.isArray(call) || call.jsonrpc !== "2.0" || typeof call.method !== "string") return failed(null, -32600, "That is not a request.", 400);
    if (call.id === undefined || call.id === null) return new Response(null, { status: 202 });
    const result = await answer(call);
    return result === undefined ? failed(call.id, call.method === "tools/call" ? -32602 : -32601, "Ghar FM does not have that.") : reply({ jsonrpc: "2.0", id: call.id, result });
  } catch (error) {
    if (error instanceof Refused) return failed(null, -32000, error.message, error.status);
    console.error("cowork failed:", error instanceof Error ? error.name : "unknown");
    return failed(null, -32603, "Something went wrong on our side. Please try again.", 500);
  }
}
/** We never speak first, so there is no stream to open. */
export const GET = () => new Response(null, { status: 405, headers: { allow: "POST" } });
