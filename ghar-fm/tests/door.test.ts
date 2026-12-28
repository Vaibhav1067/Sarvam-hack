import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { route, type Body } from "../src/server/door";
import { network } from "./stub";

const send = (body: unknown, address = "192.0.2.1") =>
  new Request("http://localhost/api/test", { method: "POST", headers: { "x-forwarded-for": address }, body: typeof body === "string" ? body : JSON.stringify(body) });

/** A route that remembers who got in. Storage knows every family whose token is "right". */
function door(t: TestContext, rules?: Parameters<typeof route>[1]) {
  const inside: Body[] = [];
  const asked = network(t, ({ body }) => ({ json: body.p_token === "right" }));
  return { inside, asked, open: route(async (body) => { inside.push(body); return { ok: true }; }, rules) };
}

test("a family gets in, and a phone with the wrong token does not", async (t) => {
  const { inside, open } = door(t);
  assert.equal((await open(send({ family: "a1", token: "right" }))).status, 200);
  assert.equal((await open(send({ family: "a1", token: "wrong" }))).status, 403);
  assert.equal(inside.length, 1);
});

test("a guest is refused where guests are not welcome", async (t) => {
  const { inside, open } = door(t);
  assert.equal((await open(send({ guest: true }))).status, 401);
  assert.equal(inside.length, 0);
});

test("a guest on an open route cannot pass for a family", async (t) => {
  const { inside, open } = door(t, { guests: true });
  assert.equal((await open(send({ guest: true, family: "a2", token: "right" }, "192.0.2.2"))).status, 200);
  assert.notEqual(inside[0]!.family, "a2");
  assert.equal(inside[0]!.token, "");
});

test("a body that is too big or not JSON goes no further", async (t) => {
  const { inside, asked, open } = door(t, { most: 100 });
  assert.equal((await open(send({ family: "a3", token: "right", audio: "x".repeat(100) }))).status, 413);
  assert.equal((await open(send("{ half a bo"))).status, 400);
  assert.equal(inside.length + asked.length, 0);
});

test("the 61st request of a family in one minute is refused, until the minute is over", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const { open } = door(t);
  const knock = async (family: string) => (await open(send({ family, token: "right" }))).status;
  for (let i = 1; i <= 60; i++) assert.equal(await knock("a4"), 200, `request ${i}`);
  assert.equal(await knock("a4"), 429);
  assert.equal(await knock("a5"), 200, "another family has to wait for this one");
  t.mock.timers.tick(60_001);
  assert.equal(await knock("a4"), 200);
});

test("a guest gets 20 requests a minute, and each address has its own", async (t) => {
  const { open } = door(t, { guests: true });
  const knock = async (address: string) => (await open(send({ guest: true }, address))).status;
  for (let i = 1; i <= 20; i++) assert.equal(await knock("192.0.2.6"), 200, `request ${i}`);
  assert.equal(await knock("192.0.2.6"), 429);
  assert.equal(await knock("192.0.2.7"), 200);
});

test("a crash says nothing about what was in the note", async (t) => {
  network(t, () => ({ json: true }));
  const log = t.mock.method(console, "error", () => {});
  const response = await route(async () => { throw new Error("secret words"); })(send({ family: "a8", token: "right" }));
  assert.equal(response.status, 500);
  assert.ok(!(await response.text()).includes("secret"));
  assert.ok(!log.mock.calls.flatMap((call) => call.arguments).map(String).join().includes("secret"));
});

test("a body that is not a form of any kind is refused politely", async (t) => {
  const { inside, open } = door(t, { guests: true });
  for (const body of ["null", "7", '"hello"', "[]"]) assert.ok([400, 401].includes((await open(send(body))).status), body);
  assert.equal(inside.length, 0);
});
