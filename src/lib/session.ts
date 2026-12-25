import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Who is using the app. Set when a member creates or joins a family.
 * The cookie is signed, not encrypted: it holds two ids and nothing private.
 */
export type Session = { memberId: string; familyId: string };

const COOKIE = "ghar_session";
const MAX_AGE_SECONDS = 180 * 24 * 60 * 60;

function secret(): string {
  const value = process.env.SESSION_SECRET ?? "";
  if (value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters.");
  return value;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

function serialise(value: string, maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

/** A Set-Cookie header value for this member. */
export function createSessionCookie({ memberId, familyId }: Session): string {
  const payload = Buffer.from(
    JSON.stringify({ m: memberId, f: familyId, t: Date.now() }),
  ).toString("base64url");
  return serialise(`${payload}.${sign(payload)}`, MAX_AGE_SECONDS);
}

export function clearSessionCookie(): string {
  return serialise("", 0);
}

/** The session in this request, or null if it is missing, forged or expired. */
export function readSession(request: Request): Session | null {
  const cookies = request.headers.get("cookie") ?? "";
  const raw = cookies
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [payload, signature] = raw?.split(".") ?? [];
  if (!payload || !signature) return null;

  const expected = Buffer.from(sign(payload));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  try {
    const { m, f, t } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof m !== "string" || typeof f !== "string" || typeof t !== "number") return null;
    if (Date.now() - t > MAX_AGE_SECONDS * 1000) return null;
    return { memberId: m, familyId: f };
  } catch {
    return null;
  }
}
