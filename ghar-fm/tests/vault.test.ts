import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import { list, put } from "../src/lib/bank";
import { fromBase64, toBase64 } from "../src/lib/bytes";
import { lock, newCode, openFamily, readCode, unlock } from "../src/lib/vault";
import { network } from "./stub";

const random = (count: number) => new Uint8Array(randomBytes(count));
const family = openFamily(newCode(random));
const note = { text: "आज अचार बनाया 🥕", secs: 12 };

test("what a family locks opens again on another phone with the same code", () => {
  const body = lock(family, "note", "one", note, random);
  assert.deepEqual(unlock(openFamily(family.code), "note", "one", body), note);
});

test("another family cannot open it", () => {
  const body = lock(family, "note", "one", note, random);
  assert.throws(() => unlock(openFamily(newCode(random)), "note", "one", body));
  // Not even one that got hold of the right id and token, which our own storage sees.
  assert.throws(() => unlock({ ...family, key: openFamily(newCode(random)).key }, "note", "one", body));
});

test("it does not open after any one byte was changed", () => {
  const bytes = fromBase64(lock(family, "note", "one", note, random));
  for (let i = 0; i < bytes.length; i++) {
    const changed = Uint8Array.from(bytes);
    changed[i]! ^= 1;
    assert.throws(() => unlock(family, "note", "one", toBase64(changed)), `byte ${i} was changed and nobody noticed`);
  }
});

test("a locked row cannot be passed off as another row or another kind", () => {
  const body = lock(family, "note", "one", note, random);
  assert.throws(() => unlock(family, "note", "two", body));
  assert.throws(() => unlock(family, "member", "one", body));
});

test("a code typed with small letters, spaces and look-alikes is still the same family", () => {
  assert.equal(readCode("oi23 4567 89ab cdef ghjk"), "0123-4567-89AB-CDEF-GHJK");
  assert.equal(readCode(family.code.toLowerCase()), family.code);
  assert.equal(readCode(family.code.slice(0, -1)), null);
  assert.equal(readCode(`${family.code.slice(0, -1)}U`), null);
});

test("only locked words leave the phone, and a row that does not open is left out of the list", async (t) => {
  const rows: Record<string, unknown>[] = [];
  const asked = network(t, ({ url, body }) => {
    if (url.endsWith("/sealed_put")) rows.push({ id: body.p_id, body: body.p_body, created_at: "2026-12-01" });
    return { json: url.endsWith("/sealed_list") ? rows : null };
  });
  await put(family, "note", { text: "carrot pickle" }, random);
  const sent = JSON.stringify(asked[0]!.body);
  assert.ok(!sent.includes("carrot") && !sent.includes(family.code) && !sent.includes(toBase64(family.key)));

  rows.push({ id: "odd", body: lock(openFamily(newCode(random)), "note", "odd", note, random), created_at: "2026-12-02" });
  assert.deepEqual((await list<{ text: string }>(family, "note")).map((row) => row.text), ["carrot pickle"]);
});
