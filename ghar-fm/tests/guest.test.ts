import assert from "node:assert/strict";
import { test } from "node:test";
import { fromText, toBase64 } from "../src/lib/bytes";
import { linkOf, readLink, SAMPLE_GUEST, type Guest } from "../src/lib/guest";

const dadi: Guest = { ...SAMPLE_GUEST, code: "0123-4567-89AB-CDEF-GHJK", id: "guest-0001", name: "दादी 🌼" };
const hashOf = (link: string) => link.slice(link.indexOf("#"));
const packed = (parts: unknown) => `#${toBase64(fromText(JSON.stringify(parts)))}`;
const parts = [dadi.code, dadi.id, dadi.name, dadi.lang, dadi.gender, dadi.face, dadi.from, dadi.fromFace];
const but = (at: number, value: unknown) => packed(parts.map((part, i) => (i === at ? value : part)));

test("a link made for Dadi opens as Dadi, in her language", () => {
  assert.deepEqual(readLink(hashOf(linkOf(dadi))), dadi);
  assert.deepEqual(readLink(hashOf(linkOf(SAMPLE_GUEST))), SAMPLE_GUEST);
});

test("the family's code is only behind the #, and nothing in the link breaks in a chat", () => {
  // Names of every length, so that the packed text ends in every possible way.
  for (const name of ["Dadi", "Dadi?", "Dadi??", "Dadi>>>", "दादी"]) {
    const link = linkOf({ ...dadi, name });
    assert.match(link, /^https?:\/\/[^#]+\/bolo#[\w-]+$/);
    assert.equal(readLink(hashOf(link))?.name, name);
  }
});

test("a link that lost letters on the way is refused, wherever it was cut", () => {
  const hash = hashOf(linkOf(dadi));
  for (let length = 0; length < hash.length; length++) assert.equal(readLink(hash.slice(0, length)), null, `cut after ${length} letters`);
});

test("a link that was made up is refused", () => {
  assert.deepEqual(readLink(packed(parts)), dadi);
  assert.equal(readLink("#hello"), null);
  assert.equal(readLink(packed({ code: dadi.code })), null);
  assert.equal(readLink(packed(parts.slice(0, 7))), null);
  assert.equal(readLink(but(0, "not a code")), null);
  assert.equal(readLink(but(1, "../../x")), null);
  assert.equal(readLink(but(2, "  ")), null);
  assert.equal(readLink(but(3, "fr-FR")), null);
  assert.equal(readLink(but(5, "stranger")), null);
  assert.equal(readLink(but(7, 5)), null);
});
