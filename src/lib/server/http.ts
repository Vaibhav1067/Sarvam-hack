import "server-only";
import { z } from "zod";
import type { ErrorCode, ErrorResponse } from "../contract";
import { findMember, type MemberRow } from "../db/families";
import { SarvamError, type SarvamErrorKind } from "../sarvam/errors";
import { readSession } from "../session";

const STATUS: Record<ErrorCode, number> = {
  invalid_request: 400, not_signed_in: 401, not_found: 404, conflict: 409,
  rate_limited: 429, daily_limit: 429, unavailable: 503, server_error: 500,
};

/** An expected problem, with a message written for the person using the app. */
export class ApiProblem extends Error {
  constructor(readonly code: ErrorCode, message: string) {
    super(message);
    this.name = "ApiProblem";
  }
}

export const notFound = (what: string) => new ApiProblem("not_found", `We could not find that ${what}.`);

const DAILY_LIMIT = "Ghar FM has done all it can for today. Please come back tomorrow.";
const BUSY = "This is taking longer than usual. Please try again in a minute.";

const SARVAM_PROBLEMS: Record<SarvamErrorKind, [ErrorCode, string]> = {
  daily_limit: ["daily_limit", DAILY_LIMIT],
  no_credits: ["daily_limit", DAILY_LIMIT],
  rate_limited: ["unavailable", BUSY],
  unavailable: ["unavailable", BUSY],
  auth: ["unavailable", "Ghar FM is not set up correctly yet. Please tell the person who runs it."],
  bad_request: ["unavailable", "We could not work with that recording. Please try another one."],
};

/** The problem to show for any error. Unexpected errors never reveal their details. */
export function toProblem(error: unknown): ApiProblem {
  if (error instanceof ApiProblem) return error;
  if (error instanceof SarvamError) return new ApiProblem(...SARVAM_PROBLEMS[error.kind]);
  if (error instanceof z.ZodError) {
    const issue = error.issues[0];
    // Our own messages are full sentences. Zod's defaults are written for developers.
    const isOurs = issue && /^[A-Z].*\.$/.test(issue.message);
    return new ApiProblem("invalid_request", isOurs ? issue.message : "Something in the form is missing or not right.");
  }
  return new ApiProblem("server_error", "Something went wrong on our side. Please try again.");
}

type Params = { params: Promise<Record<string, string>> };
type Handler = (request: Request, params: Record<string, string>) => Promise<Response>;

/** Wraps a route so that every error becomes the contract's error shape. */
export function route(handler: Handler) {
  return async (request: Request, context: Params): Promise<Response> => {
    try {
      return await handler(request, (await context?.params) ?? {});
    } catch (error) {
      const problem = toProblem(error);
      if (problem.code === "server_error" || problem.code === "unavailable") {
        // The name and message of our own errors hold no names, words, numbers or keys.
        const { name, message } = error instanceof Error ? error : { name: "Unknown", message: "" };
        console.error(`${request.method} ${new URL(request.url).pathname}: ${name}: ${message}`);
      }
      const body: ErrorResponse = { error: { code: problem.code, message: problem.message } };
      return Response.json(body, { status: STATUS[problem.code] });
    }
  };
}

/** The member using this device. Throws when the cookie is missing or the member is gone. */
export async function requireMember(request: Request): Promise<MemberRow> {
  const session = readSession(request);
  const member = session && (await findMember(session.memberId, session.familyId));
  if (!member) throw new ApiProblem("not_signed_in", "Please start a family or join one first.");
  return member;
}

export async function readJson<T extends z.ZodType>(request: Request, schema: T): Promise<z.output<T>> {
  const body = await request.json().catch(() => {
    throw new ApiProblem("invalid_request", "Something in the form is missing or not right.");
  });
  return schema.parse(body);
}

/** Checks an id from the address, so that nonsense is "not found" and not a database error. */
export function readId(value: string | undefined, what: string): string {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success) throw notFound(what);
  return parsed.data;
}
