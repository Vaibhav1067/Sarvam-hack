/**
 * EmbeddingGemma 2 in Token Factory: text as numbers, so that a story can be found by what
 * it means. The SDK has no method for it, so its pass-through fetch is used, which keeps our
 * retries, errors, timeout and base URL the same as for every other call.
 */
import "server-only";
import { SarvamAIEnvironment, SarvamAIError } from "sarvamai";
import { z } from "zod";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { SarvamError } from "./errors";
import { cost } from "./prices";

const MODEL = "embeddinggemma-2";
const SIZE = 768;
/** Finding by meaning is an extra, so nobody is kept waiting long for it. */
const TIMEOUT_SECONDS = 10;

/** The model was trained to see these before a stored text and before a question. */
export const asDocument = (text: string) => `title: none | text: ${text}`;
export const asQuery = (text: string) => `task: search result | query: ${text}`;

const Reply = z.object({
  data: z.array(z.object({ index: z.number().int().nonnegative(), embedding: z.array(z.number()).length(SIZE) })),
  usage: z.object({ prompt_tokens: z.number().optional(), total_tokens: z.number().optional() }).optional(),
});

async function request(input: string[]): Promise<unknown> {
  return callSarvam(async (client, options) => {
    // A full address, because the pass-through would put a bare path under the dubbing one.
    const base = process.env.SARVAM_BASE_URL || SarvamAIEnvironment.Production.base;
    const response = await client.fetch(
      `${base.replace(/\/$/, "")}/v2/embeddings`,
      { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ model: MODEL, input }) },
      { ...options, timeoutInSeconds: TIMEOUT_SECONDS },
    );
    const body: unknown = await response.json().catch(() => undefined);
    if (!response.ok) throw new SarvamAIError({ statusCode: response.status, body, rawResponse: response });
    return body;
  });
}

/** One vector of length 1 for each text, in order, so a dot product says how alike two are. */
export async function embed(input: string[], familyId: string): Promise<number[][]> {
  if (!input.length) return [];
  await checkCredits();
  const reply = Reply.safeParse(await request(input));
  if (!reply.success) throw new SarvamError("unavailable");
  const { data, usage } = reply.data;
  await logUsage("embed", familyId, cost.embed(usage?.total_tokens ?? usage?.prompt_tokens ?? 0));

  const byIndex = new Map(data.map((item) => [item.index, item.embedding]));
  return input.map((_, index) => {
    const vector = byIndex.get(index);
    if (!vector) throw new SarvamError("unavailable");
    return vector;
  });
}
