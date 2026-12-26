/**
 * Checks the Cowork door of a running server the way Cowork knocks on it. About 1 credit with --sarvam, none without.
 * The server and this script need the same .env. Run: npx tsx --env-file=.env scripts/check-cowork.mts http://localhost:8092 --sarvam
 */
import { randomUUID } from "node:crypto";
import { coworkKey, familyOf } from "../src/server/cowork";

const base = process.argv[2] ?? "http://localhost:8092", paid = process.argv.includes("--sarvam"), family = randomUUID(), key = coworkKey(family);
let failed = 0;
const check = (name: string, good: boolean) => { console.log(good ? "ok  " : "FAIL", name); if (!good) failed++; };
const knock = (body: unknown, auth: string | null = `Bearer ${key}`) =>
  fetch(`${base}/api/cowork`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...(auth ? { authorization: auth } : null) }, body: typeof body === "string" ? body : JSON.stringify(body) });
const rpc = (method: string, params?: unknown, id: number | undefined = 1) => ({ jsonrpc: "2.0", id, method, params });
const result = async (response: Response) => ((await response.json()) as { result: any }).result; // eslint-disable-line @typescript-eslint/no-explicit-any

check("a key leads back to its family", familyOf(key) === family);
check("a key with one letter changed is refused", familyOf(key.slice(0, -1) + (key.endsWith("0") ? "1" : "0")) === null);
check("a key moved to another family is refused", familyOf(key.replace(family.replace(/-/g, ""), randomUUID().replace(/-/g, ""))) === null);
check("no key gets 401", (await knock(rpc("tools/list"), null)).status === 401);
check("a made-up key gets 401", (await knock(rpc("tools/list"), "Bearer hello")).status === 401);
check("GET gets 405", (await fetch(`${base}/api/cowork`)).status === 405);
const hello = await result(await knock(rpc("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "check", version: "1" } })));
check("it says hello in the version we asked for", hello.protocolVersion === "2025-06-18" && !!hello.capabilities.tools);
check("a notice gets 202 and no words", (await knock({ jsonrpc: "2.0", method: "notifications/initialized" })).status === 202);
const { tools } = await result(await knock(rpc("tools/list")));
check("it shows two tools and none of their insides", tools.length === 2 && tools.every((tool: object) => !("work" in tool)));
check("broken JSON gets 400", (await knock("{")).status === 400);
check("an unknown tool is an error", !!((await (await knock(rpc("tools/call", { name: "delete_everything" }))).json()) as { error?: unknown }).error);
check("a language we do not have is explained to the agent", (await result(await knock(rpc("tools/call", { name: "plan_family_call", arguments: { name: "Dadi", language: "fr-FR" } })))).isError === true);
check("a stranger gets no key", (await fetch(`${base}/api/cowork-key`, { method: "POST", body: JSON.stringify({ family, token: "0".repeat(64) }) })).status === 403);
if (paid) {
  const plan = await result(await knock(rpc("tools/call", { name: "plan_family_call", arguments: { name: "Dadi", language: "hi-IN", opening: "Did you make carrot pickle today?", speaker_gender: "female" } })));
  console.log(plan.content[0].text);
  check("Dadi's sentence is in Hindi, and in English letters", /[\u0900-\u097F]/.test(plan.structuredContent.say) && /^[\x20-\x7E]+$/.test(plan.structuredContent.say_in_english_letters));
  const show = await result(await knock(rpc("tools/call", { name: "write_family_show", arguments: { notes: [{ name: "Dadi", said: "I made carrot pickle today." }, { name: "Kavin", said: "I cooked sambar for the first time." }] } })));
  console.log(show.content[0].text);
  check("the show has a line for each person and someone to phone", show.structuredContent.host.before_each_note.length === 2 && ["Dadi", "Kavin"].includes(show.structuredContent.phone));
}
let last = 200;
for (let i = 0; i < 25 && last !== 429; i++) last = (await knock(rpc("ping"))).status;
check("too many knocks in a minute get 429", last === 429);
console.log(failed ? `${failed} failed` : "all good");
process.exit(failed ? 1 : 0);
