import assert from "node:assert/strict";
import { test } from "node:test";
import { coworkKey, familyOf } from "../src/server/cowork";
import "./stub";

const family = "00000000-0000-4000-8000-00000000000a", other = "00000000-0000-4000-8000-00000000000b";

test("a Cowork key opens the family it was made for", () => {
  assert.equal(familyOf(coworkKey(family)), family);
  assert.equal(familyOf(` ${coworkKey(family)}\n`), family);
});

test("a key that was changed or made up opens nothing", () => {
  const key = coworkKey(family), last = key.at(-1) === "0" ? "1" : "0";
  assert.equal(familyOf(key.slice(0, -1) + last), null);
  assert.equal(familyOf(key.replace(family.replace(/-/g, ""), other.replace(/-/g, ""))), null);
  assert.equal(familyOf(key.slice(0, -1)), null);
  assert.equal(familyOf(""), null);
});
