/** Does a talk with the host leave only the person's own story on the tape? Spends nothing. Run: npx tsx scripts/check-talk.mts */
import { HZ, keepVoice } from "../src/lib/turns";

let failed = 0;
const check = (name: string, good: boolean, saw?: unknown) => { console.log(good ? "ok  " : "FAIL", name, good ? "" : saw ?? ""); if (!good) failed++; };
/** Sound as the microphone gives it: 10 milliseconds at a time, two bytes for each sample. */
const pieces = (secs: number, loud: number, pitch = 220) => Array.from({ length: Math.round(secs * 100) }, (_, n) => {
  const bytes = new Uint8Array(HZ / 50), view = new DataView(bytes.buffer);
  for (let i = 0; i < HZ / 100; i++) view.setInt16(i * 2, Math.sin(((n * HZ) / 100 + i) * ((2 * Math.PI * pitch) / HZ)) * loud * 32767, true);
  return bytes;
});
type Part = ["host" | "me" | "quiet", number];
const talk = (parts: Part[]) => {
  const kept = keepVoice();
  for (const [who, secs] of parts) {
    kept.turn(who === "host" ? "host" : "me");
    for (const piece of pieces(secs, who === "me" ? 0.3 : who === "host" ? 0.2 : 0.002)) kept.hear(piece);
  }
  return kept.story();
};
const secs = (sound: Int16Array | null) => (sound ? sound.length / HZ : 0);
const near = (value: number, wanted: number, by = 0.6) => Math.abs(value - wanted) <= by;

const whole = secs(talk([["host", 6], ["quiet", 1.5], ["me", 8], ["quiet", 1], ["host", 3], ["me", 4], ["quiet", 1], ["host", 5], ["me", 2], ["host", 3]]));
check("keeps the story and the detail, and leaves the goodbye out", near(whole, 13), whole); // 12 seconds of speech, a gap, and a little room around each part
const three = secs(talk([["host", 6], ["me", 4], ["host", 1], ["me", 4], ["host", 3], ["me", 4], ["host", 4], ["me", 2], ["host", 2]]));
check("a story in three parts stays whole", near(three, 12.6), three);
const host = secs(talk([["host", 9]]));
check("the host alone is no note", host === 0, host);
const yes = secs(talk([["host", 6], ["me", 9], ["host", 3], ["me", 0.6], ["host", 3]]));
check("a short yes is left out", near(yes, 9), yes);
const early = secs(talk([["host", 6], ["me", 5], ["host", 2], ["me", 4]]));
check("hanging up early keeps everything said", near(early, 9), early);
const long = secs(talk([["host", 4], ["me", 25], ["host", 3], ["me", 20], ["host", 3], ["me", 1]]));
check("never longer than Saaras can hear", long > 25 && long <= 29, long);
const pause = secs(talk([["host", 4], ["me", 3], ["quiet", 6], ["me", 3]]));
check("a long pause becomes a breath", near(pause, 6.7), pause);
const silent = secs(talk([["host", 4], ["quiet", 10]]));
check("silence is no note", silent === 0, silent);
const soft = keepVoice();
soft.turn("me");
for (const piece of pieces(5, 0.03)) soft.hear(piece);
check("a soft voice still counts", near(secs(soft.story()), 5), secs(soft.story()));
const reused = keepVoice(), one = pieces(0.01, 0.3)[0]!;
reused.turn("me");
for (let i = 0; i < 300; i++) reused.hear(one);
one.fill(0);
check("keeps its own copy of the sound", (reused.story()?.some((s) => s !== 0)) ?? false);

console.log(failed ? `${failed} failed` : "All good");
process.exit(failed ? 1 : 0);
