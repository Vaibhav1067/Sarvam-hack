/** EmbeddingGemma 2 in Sarvam's Token Factory: finds what somebody said by what it means, in whatever language you ask. */
import { ask, Refused } from "./sarvam";

const SIZE = 768;

/** How close each text is to the question, from 0 to 1. The vectors have length 1, so a dot product says it. */
export async function closeness(question: string, texts: string[]): Promise<number[]> {
  // The model was trained to see these words before a question and before a stored text.
  const input = [`task: search result | query: ${question}`, ...texts.map((text) => `title: none | text: ${text}`)];
  const { data } = await ask<{ data: { index: number; embedding: number[] }[] }>("/v2/embeddings", { model: "embeddinggemma-2", input }, { wait: 15_000 });
  const at = new Map(data.map((one) => [one.index, one.embedding])), query = at.get(0);
  if (query?.length !== SIZE) throw new Refused("The search did not work. Please try again.", 502);
  return texts.map((_, i) => (at.get(i + 1) ?? []).reduce((sum, x, k) => sum + x * query[k]!, 0));
}
