import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { hostScript, type HostNote } from "../src/server/host";
import { Refused } from "../src/server/sarvam";
import { network, noWaiting } from "./stub";

const note = (name: string, more: Partial<HostNote> = {}): HostNote => ({ name, text: `${name} says hello.`, me: false, ...more });
const notes = [note("Meera", { me: true }), note("Kavin"), note("Dadi", { worried: true }), note("Ravi Chacha")];
const calm = notes.map((one) => ({ ...one, worried: false }));

/** A writer that fills in every field it is asked for, and picks this number to call. */
const writer = (t: TestContext, call: string) => network(t, ({ body }) => {
  const format = body.response_format as { json_schema: { schema: { required: string[] } } };
  const script = Object.fromEntries(format.json_schema.schema.required.map((field) => [field, field === "call" ? call : `words for ${field}`]));
  return { json: { choices: [{ message: { content: JSON.stringify(script) } }] } };
});

test("someone Prism worries about is the one to call, whoever the writer picks", async (t) => {
  for (const pick of ["2", "3", "4", "nobody"]) {
    writer(t, pick);
    assert.equal((await hostScript(notes)).call, "Dadi", `the writer picked ${pick}`);
  }
});

test("when nobody is in trouble, the writer's choice stands", async (t) => {
  writer(t, "4");
  assert.equal((await hostScript(calm)).call, "Ravi Chacha");
});

test("nobody is asked to phone themselves", async (t) => {
  writer(t, "1");
  assert.notEqual((await hostScript(calm)).call, "Meera");
});

test("every note gets its own line, in order", async (t) => {
  writer(t, "2");
  assert.deepEqual((await hostScript(notes)).lines, ["words for lead_1", "words for lead_2", "words for lead_3", "words for lead_4"]);
});

test("the family still gets a whole show when the writer sends nothing useful", async (t) => {
  for (const content of [null, "", "{ cut off", "{}", "null"]) {
    const asked = network(t, () => ({ json: { choices: [{ message: { content } }] } }));
    const script = await hostScript(notes);
    assert.equal(asked.length, 3, "it should ask again before giving up");
    assert.equal(script.lines.length, notes.length);
    assert.ok([script.title, script.intro, ...script.lines, script.outro, script.reason, script.opener].every((line) => line.trim()));
    assert.equal(script.call, "Dadi");
    assert.ok(script.outro.includes("Dadi"));
  }
});

test("a show with only the listener in it is refused before anything is spent", async (t) => {
  const asked = writer(t, "1");
  await assert.rejects(hostScript([note("Meera", { me: true })]), Refused);
  assert.equal(asked.length, 0);
});

test("the family still gets a show when Sarvam does not answer", async (t) => {
  noWaiting(t);
  network(t, () => ({ status: 503, json: {} }));
  const script = await hostScript(notes);
  assert.equal(script.call, "Dadi");
  assert.equal(script.lines.length, notes.length);
});

test("the host is told not to guess who is a man or a woman, and is gentle when somebody is in trouble", async (t) => {
  const asked = writer(t, "3");
  await hostScript(notes);
  await hostScript(calm);
  const [worried, cheerful] = asked.map(({ body }) => (body.messages as { content: string }[])[0]!.content);
  assert.match(worried!, /Never write he, she/);
  assert.match(worried!, /fell on the stairs|hospital/);
  assert.doesNotMatch(cheerful!, /fell on the stairs|hospital/);
});

test("the first question to somebody in trouble is always how they are", async (t) => {
  writer(t, "3");
  assert.equal((await hostScript(notes)).opener, "How are you feeling now?");
  assert.equal((await hostScript(calm)).opener, "words for opener");
});

test("the show ends by asking for that call in plain words", async (t) => {
  writer(t, "3");
  assert.equal((await hostScript(notes)).outro, "Thank you for telling us, Dadi. Everyone, please call Dadi now, and ask how they are feeling.");
  assert.equal((await hostScript(calm)).outro, "words for outro");
});
