/**
 * auth         the key is missing or wrong
 * no_credits   the Sarvam account is empty. Trying again does not help
 * daily_limit  our own limit for today was reached. Sarvam was not called
 * bad_request  Sarvam refused the input
 * rate_limited too many requests right now
 * unavailable  Sarvam had a problem, or did not answer in time
 */
export type SarvamErrorKind =
  | "auth" | "no_credits" | "daily_limit" | "bad_request" | "rate_limited" | "unavailable";

const MESSAGES: Record<SarvamErrorKind, string> = {
  auth: "The Sarvam key is missing or was refused.",
  no_credits: "The Sarvam account has no credits left.",
  daily_limit: "Ghar FM has used its credits for today.",
  bad_request: "Sarvam could not use this input.",
  rate_limited: "Sarvam is busy.",
  unavailable: "Sarvam did not answer.",
};

/** Holds no key, audio or text, so it is safe to log. */
export class SarvamError extends Error {
  constructor(readonly kind: SarvamErrorKind, readonly status?: number, readonly code?: string) {
    super(MESSAGES[kind]);
    this.name = "SarvamError";
  }
}
