/** Checks the lock, and the real Supabase project from outside, as a stranger would reach it. Run: npx tsx scripts/check-vault.mts */
import { randomBytes } from "node:crypto";
import { createFamily, isFamily, list, put, raw, remove } from "../src/lib/bank";
import { fromBase64, toBase64 } from "../src/lib/bytes";
import { lock, newCode, newId, openFamily, readCode, unlock } from "../src/lib/vault";

const random = (n: number) => new Uint8Array(randomBytes(n));
let failed = 0;
const check = (name: string, good: boolean) => { console.log(good ? "ok  " : "FAIL", name); if (!good) failed++; };
const throws = (run: () => unknown) => { try { run(); return false; } catch { return true; } };
const refuses = async (run: () => Promise<unknown>) => { try { await run(); return false; } catch { return true; } };

for (const size of [0, 1, 2, 3, 100, 6143, 6144, 6145, 50_000]) {
  const bytes = random(size);
  if (toBase64(bytes) !== Buffer.from(bytes).toString("base64") || !Buffer.from(fromBase64(toBase64(bytes))).equals(Buffer.from(bytes))) check(`base64 of ${size}`, false);
}
const a = openFamily(newCode(random)), b = openFamily(newCode(random)), id = newId(random);
check("a code can be typed loosely", readCode(` ${a.code.toLowerCase().replace(/-/g, " ")} `) === a.code);
check("a wrong code is refused", readCode("HELLO") === null);
check("the same code gives the same family", openFamily(a.code).id === a.id);
const words = { name: "Meera", text: "आज मैंने गाजर का अचार डाला है", audio: toBase64(random(300_000)) };
const body = lock(a, "note", id, words, random);
check("opens with the family's key", JSON.stringify(unlock(a, "note", id, body)) === JSON.stringify(words));
check("another family cannot open it", throws(() => unlock({ ...b, id: a.id }, "note", id, body)));
check("the stored id and token do not open it", throws(() => unlock({ ...a, key: Uint8Array.from(Buffer.from(a.token, "hex")) }, "note", id, body)));
check("a changed letter is noticed", throws(() => unlock(a, "note", id, body.slice(0, 500) + (body[500] === "A" ? "B" : "A") + body.slice(501))));
check("a swapped row is noticed", throws(() => unlock(a, "note", newId(random), body)));

await createFamily(a);
check("our family is known", await isFamily(a));
check("a stranger's token is refused", !(await isFamily({ id: a.id, token: b.token })));
const { id: kept } = await put(a, "note", words, random);
const back = await list<typeof words>(a, "note");
check("a note comes back whole", back.length === 1 && back[0]!.audio === words.audio && back[0]!.text === words.text);
const seen = (await raw(a, "note"))!;
check("what is stored holds no words", !seen.includes("Meera") && !Buffer.from(seen, "base64").toString("utf8").includes("Meera") && !Buffer.from(seen, "base64").toString("utf8").includes("गाजर"));
check("a stranger cannot list", await refuses(() => list({ ...a, token: b.token }, "note")));
check("a stranger cannot delete", await refuses(() => remove({ ...a, token: b.token }, kept)));
const url = "https://yandzqcsaxnrnlqjdkwx.supabase.co/rest/v1/", key = "sb_publishable_M9GLqjy1qMbR_lMZqubGKQ_gSW4v7WG";
for (const table of ["sealed", "families"]) {
  const reply = await fetch(`${url}${table}?select=*`, { headers: { apikey: key } });
  check(`the table ${table} cannot be read directly (${reply.status})`, !reply.ok);
}
await remove(a, kept);
check("a deleted note is gone", (await list(a, "note")).length === 0);
console.log(failed ? `${failed} failed` : "all good", a.id);
