import "server-only";
import type { SarvamAI } from "sarvamai";
import { z } from "zod";
import { cacheKey, readCache, writeCache } from "./cache";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { cost } from "./prices";
import { scopeColumns, scopeKey, type Scope } from "./scope";

const MODEL = "sarvam-prism";
/** Everything asked here is an extra, so nobody is kept waiting long for it. */
const TIMEOUT_SECONDS = 10;

type Question = SarvamAI.SystemOneQuestion.Noul | SarvamAI.SystemOneQuestion.Choice;
type Questions = Record<string, Question>;
/** A yes or no answers with the probability of yes. A choice names the likeliest option. */
export type Answers<Q extends Questions> = {
  [Id in keyof Q]?: Q[Id] extends { type: "noul" } ? { noul: number } : { choice: string };
};

type Input<Q extends Questions> = { state: string; questions: Q; scope: Scope };

const Noul = z.object({ noul: z.number().min(0).max(1) });
const Choice = z.object({ choice: z.string() });

/** Keeps the answers that fit their question. An odd one is left out, not guessed at. */
function usable<Q extends Questions>(questions: Q, answers: unknown): Answers<Q> {
  const given = (typeof answers === "object" && answers !== null ? answers : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(questions).flatMap(([id, question]) => {
    const answer = question.type === "noul"
      ? Noul.safeParse(given[id]).data
      : Choice.refine(({ choice }) => Object.hasOwn(question.criteria, choice)).safeParse(given[id]).data;
    return answer ? [[id, answer]] : [];
  })) as Answers<Q>;
}

const keyOf = ({ state, questions, scope }: Input<Questions>) =>
  cacheKey({
    product: "decide", scope: scopeKey(scope), model: MODEL,
    settings: { questions: JSON.stringify(questions) }, input: state,
  });

/** What was answered before, or null. Never asks Sarvam, so it costs nothing. */
export async function decidedBefore<Q extends Questions>(input: Input<Q>): Promise<Answers<Q> | null> {
  const cached = await readCache(keyOf(input));
  return cached ? (cached.result as Answers<Q>) : null;
}

/** Asks Sarvam Prism every question about one state, in one request. */
export async function decide<Q extends Questions>(input: Input<Q>): Promise<Answers<Q>> {
  const { state, questions, scope } = input;
  const before = scope.isTemporary ? null : await decidedBefore(input);
  if (before) return before;

  await checkCredits();
  const response = await callSarvam((client, options) =>
    client.decisions.create({ model: MODEL, state, questions }, { ...options, timeoutInSeconds: TIMEOUT_SECONDS }));
  await logUsage("decide", scope.familyId, cost.decide(response.usage?.input_tokens ?? 0));

  const answers = usable(questions, response.answers);
  if (!scope.isTemporary && Object.keys(answers).length) {
    await writeCache({ key: keyOf(input), kind: "decide", result: answers, ...scopeColumns(scope) });
  }
  return answers;
}
