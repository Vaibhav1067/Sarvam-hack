import "server-only";
import { cacheKey, readCache, writeCache } from "./cache";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { SarvamError } from "./errors";
import { cost } from "./prices";
import { scopeColumns, scopeKey, type Scope } from "./scope";

const MODEL = "sarvam-105b";
/** Reasoning counts towards this, so a small number can leave no room for the answer. */
const MAX_TOKENS = 4_000;

type Input = {
  system: string;
  user: string;
  /** A JSON Schema that the answer must follow. */
  schema: { name: string; schema: Record<string, unknown> };
  scope: Scope;
};

/**
 * Asks Sarvam 105B for JSON and returns it parsed but not validated. Callers check it with
 * Zod. Returns undefined when the answer was empty, cut off or not JSON.
 */
export async function chatJson({ system, user, schema, scope }: Input): Promise<unknown> {
  const key = cacheKey({
    product: "chat", scope: scopeKey(scope), model: MODEL,
    settings: { schema: JSON.stringify(schema), system }, input: user,
  });
  const cached = scope.isTemporary ? null : await readCache(key);
  if (cached) return cached.result;

  await checkCredits();
  const response = await callSarvam((client, options) =>
    client.chat.completionsV2({
      model: MODEL,
      messages: [{ role: "system", content: system }, { role: "user", content: user }],
      response_format: { type: "json_schema", json_schema: { ...schema, strict: true } },
      reasoning_effort: "low",
      temperature: 0.7,
      max_tokens: MAX_TOKENS,
      stream: false,
    }, options));
  if (!("choices" in response)) throw new SarvamError("unavailable");
  await logUsage("chat", scope.familyId,
    cost.chat(response.usage?.prompt_tokens ?? 0, response.usage?.completion_tokens ?? 0));

  let result: unknown;
  try {
    result = JSON.parse(response.choices[0]?.message.content ?? "");
  } catch {
    return undefined;
  }
  if (!scope.isTemporary) await writeCache({ key, kind: "chat", result, ...scopeColumns(scope) });
  return result;
}
