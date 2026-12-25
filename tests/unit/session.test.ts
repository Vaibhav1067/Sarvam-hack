import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearSessionCookie, createSessionCookie, readSession } from "@/lib/session";

const SECRET = "test-secret-that-is-long-enough-for-hmac";
const session = { memberId: "m-1", familyId: "f-1" };

function requestWith(cookie: string) {
  return new Request("http://localhost/api", { headers: { cookie } });
}
const valueOf = (setCookie: string) => setCookie.split(";")[0]!;

beforeEach(() => {
  vi.stubEnv("SESSION_SECRET", SECRET);
});

describe("session cookie", () => {
  it("round-trips the member and family", () => {
    const cookie = valueOf(createSessionCookie(session));
    expect(readSession(requestWith(`other=1; ${cookie}`))).toEqual(session);
  });

  it("cannot be read by scripts or sent from other sites", () => {
    const cookie = createSessionCookie(session);
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
  });

  it("is only sent over HTTPS in production", () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(createSessionCookie(session)).toContain("Secure");
  });

  it("rejects a cookie whose family was changed", () => {
    const [name, value] = valueOf(createSessionCookie(session)).split("=") as [string, string];
    const [, signature] = value.split(".");
    const forged = Buffer.from(JSON.stringify({ m: "m-1", f: "f-2", t: Date.now() })).toString("base64url");
    expect(readSession(requestWith(`${name}=${forged}.${signature}`))).toBeNull();
  });

  it("rejects a cookie signed with another secret", () => {
    const cookie = valueOf(createSessionCookie(session));
    vi.stubEnv("SESSION_SECRET", "a-completely-different-secret-value-123");
    expect(readSession(requestWith(cookie))).toBeNull();
  });

  it("rejects an expired cookie", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01"));
    const cookie = valueOf(createSessionCookie(session));
    vi.setSystemTime(new Date("2026-12-01"));
    expect(readSession(requestWith(cookie))).toBeNull();
    vi.useRealTimers();
  });

  it("returns null for missing or broken cookies", () => {
    expect(readSession(new Request("http://localhost"))).toBeNull();
    expect(readSession(requestWith("ghar_session=nonsense"))).toBeNull();
  });

  it("refuses to run with a short secret", () => {
    vi.stubEnv("SESSION_SECRET", "short");
    expect(() => createSessionCookie(session)).toThrow(/SESSION_SECRET/);
  });

  it("clears the cookie", () => {
    expect(clearSessionCookie()).toContain("Max-Age=0");
  });
});
