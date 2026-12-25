import { POST as create } from "@/app/api/families/route";
import { POST as join } from "@/app/api/families/join/route";
import type { FamilyResponse, NewMember } from "@/lib/contract";

type Handler<C> = (request: Request, context: C) => Promise<Response>;
type Options = { body?: unknown; form?: FormData; cookie?: string; ip?: string; url?: string; method?: string };

let nextIp = 1;

/** Calls a route the way a browser would. Every call comes from a new address unless given. */
export function call<C = unknown>(handler: Handler<C>, options: Options, params: Record<string, string> = {}) {
  const { body, form, cookie, url = "https://ghar.test/api" } = options;
  const headers = new Headers({ "x-forwarded-for": options.ip ?? `198.51.100.${nextIp++ % 250}` });
  if (cookie) headers.set("cookie", cookie);
  if (body !== undefined) headers.set("content-type", "application/json");
  const request = new Request(url, {
    method: options.method ?? (body !== undefined || form ? "POST" : "GET"),
    headers,
    body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
  });
  return handler(request, { params: Promise.resolve(params) } as C);
}

export const person = (change: Partial<NewMember> = {}): NewMember => ({
  name: "Asha", relation: "Dadi", language: "hi-IN", voiceGender: "female", ...change,
});

type SignedIn = { cookie: string; data: FamilyResponse };

async function signedIn(response: Response): Promise<SignedIn> {
  if (!response.ok) throw new Error(`Setup failed: ${await response.text()}`);
  return { cookie: response.headers.get("set-cookie")!.split(";")[0]!, data: await response.json() };
}

export const createFamily = async (familyName = "Rao", member = person()) =>
  signedIn(await call(create, { body: { familyName, member } }));

export const joinFamily = async (inviteCode: string, member: NewMember) =>
  signedIn(await call(join, { body: { inviteCode, member } }));
