import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { GET as me } from "@/app/api/families/me/route";
import { POST as join } from "@/app/api/families/join/route";
import { POST as create } from "@/app/api/families/route";
import { POST as addMember } from "@/app/api/members/route";
import { FamilyResponse } from "@/lib/contract";
import { call, createFamily, person } from "../helpers/api";
import { createWorld, type World } from "../helpers/world";

let world: World;
beforeAll(async () => { world = await createWorld(); }, 60_000);
beforeEach(() => world.reset());

describe("starting a family", () => {
  it("signs in the first member and returns a hard to guess code", async () => {
    const response = await call(create, { body: { familyName: "Rao", member: person() } });
    expect(response.status).toBe(201);
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
    const { family, me } = FamilyResponse.parse(await response.json());
    expect(family.members).toEqual([me]);
    expect(family.inviteCode).toMatch(/^[A-Z]+-[A-Z0-9]{8}$/);
  });

  it("explains what is wrong with a form", async () => {
    const response = await call(create, { body: { familyName: " ", member: person() } });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "invalid_request", message: "Please type a family name." },
    });
  });

  it("limits how many families one address can start in a day", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      statuses.push((await call(create, { body: { familyName: "Rao", member: person() }, ip: "203.0.113.9" })).status);
    }
    expect(statuses).toEqual([201, 201, 201, 201, 201, 429]);
  });
});

describe("joining", () => {
  it("accepts the code in any case", async () => {
    const first = await createFamily();
    const response = await call(join, {
      body: { inviteCode: first.data.family.inviteCode.toLowerCase(), member: person({ name: "Kavin", language: "ta-IN" }) },
    });
    expect(response.status).toBe(200);
    const { family, me } = FamilyResponse.parse(await response.json());
    expect(family.members.map((m) => m.name)).toEqual(["Asha", "Kavin"]);
    expect(me.name).toBe("Kavin");
  });

  it("does not say whether a wrong code was close", async () => {
    const response = await call(join, { body: { inviteCode: "MANGO-AAAAAAAA", member: person() } });
    expect(response.status).toBe(404);
    expect((await response.json()).error.message).toMatch(/code/);
  });

  it("slows down guessing", async () => {
    let last = 0;
    for (let i = 0; i < 11; i++) {
      last = (await call(join, { body: { inviteCode: `MANGO-${i}`, member: person() }, ip: "203.0.113.7" })).status;
    }
    expect(last).toBe(429);
  });
});

describe("the family room", () => {
  it("asks people without a cookie to join first", async () => {
    const response = await call(me, {});
    expect(response.status).toBe(401);
    expect((await response.json()).error.code).toBe("not_signed_in");
  });

  it("shows only the family in the cookie", async () => {
    const a = await createFamily("Rao");
    await createFamily("Iyer");
    const { family } = FamilyResponse.parse(await (await call(me, { cookie: a.cookie })).json());
    expect(family.name).toBe("Rao");
  });

  it("does not send phone numbers", async () => {
    const { cookie } = await createFamily("Rao", person({ phone: "98765 43210" }));
    const text = await (await call(me, { cookie })).text();
    expect(text).not.toContain("9876543210");
    expect(JSON.parse(text).me.hasPhone).toBe(true);
  });
});

describe("adding someone without a smartphone", () => {
  const nani = { ...person({ name: "Leela", relation: "Nani" }), phone: "9876543210" };

  it("remembers that they agreed to be called", async () => {
    const { cookie } = await createFamily();
    const response = await call(addMember, { cookie, body: { ...nani, phoneConsent: true } });
    const { family, me } = FamilyResponse.parse(await response.json());
    expect(family.members.find((m) => m.name === "Leela")).toMatchObject({ canBeCalled: true, hasPhone: true });
    expect(me.name).toBe("Asha");
  });

  it("does not allow calls without that consent", async () => {
    const { cookie } = await createFamily();
    const { family } = await (await call(addMember, { cookie, body: { ...nani, phoneConsent: false } })).json();
    expect(family.members[1].canBeCalled).toBe(false);
  });

  it("needs a number to record consent", async () => {
    const { cookie } = await createFamily();
    const response = await call(addMember, { cookie, body: { ...nani, phone: undefined, phoneConsent: true } });
    expect(response.status).toBe(400);
  });
});
