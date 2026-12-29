/**
 * Gives Runner its voice, once, with Sarvam Bulbul. It reads what Runner says out of src/tour/stops.ts.
 * Run: npx tsx --env-file=.env scripts/make-runner.mts [--try speaker ...]
 * A line that did not change is kept. Stops where the page plays by itself have no voice.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import ts from "typescript";
import { fromBase64 } from "../src/lib/bytes";
import { ask, hear, mp3Seconds } from "../src/server/sarvam";

const SPEAKER = "shalini_en_companion", FOLDER = "assets/audio/runner", SILENT = ["flip", "record", "q-flip"];
/** How a name is said, where the letters mislead. */
const SAID: [RegExp, string][] = [[/105B/g, "105 B"], [/\bFM\b/g, "F M"], [/\bAI\b/g, "A I"], [/\bCowork\b/g, "Co-work"]];
async function voice(text: string, speaker: string) {
  const { audios } = await ask<{ audios: string[] }>("/text-to-speech", { text: SAID.reduce((all, [from, to]) => all.replace(from, to), text), language_code: "en-IN", model: "bulbul:v4-flash", speaker, pace: 1.08, output_audio_codec: "mp3", enable_preprocessing: true });
  return fromBase64(audios[0]!);
}
const lines: [string, string][] = [], source = ts.createSourceFile("stops.ts", readFileSync("src/tour/stops.ts", "utf8"), ts.ScriptTarget.Latest, true);
const visit = (node: ts.Node): void => {
  if (ts.isObjectLiteralExpression(node)) {
    const get = (name: string) => { const found = node.properties.find((one) => ts.isPropertyAssignment(one) && one.name.getText() === name) as ts.PropertyAssignment | undefined; return found && ts.isStringLiteralLike(found.initializer) ? found.initializer.text : null; };
    const id = get("id"), say = get("say");
    if (id && say && !SILENT.includes(id)) lines.push([id, say]);
  }
  ts.forEachChild(node, visit);
};
visit(source);
if (process.argv[2] === "--try") {
  mkdirSync("node_modules/.cache/runner", { recursive: true });
  for (const speaker of process.argv.slice(3)) { try { const bytes = await voice(lines[0]![1], speaker); writeFileSync(`node_modules/.cache/runner/${speaker}.mp3`, bytes); console.log(speaker, mp3Seconds(bytes)); } catch (error) { console.log(speaker, (error as Error).message); } }
} else {
  mkdirSync(FOLDER, { recursive: true });
  const rows: string[] = [], used = new Set<string>();
  for (const [id, say] of lines) {
    const name = `${id}-${createHash("sha256").update(SPEAKER + say).digest("hex").slice(0, 6)}.mp3`, file = `${FOLDER}/${name}`;
    used.add(name);
    if (!existsSync(file)) { writeFileSync(file, await voice(say, SPEAKER)); console.log(id, "|", (await hear(new Uint8Array(readFileSync(file)), "audio/mpeg")).text); }
    rows.push(`  "${id}": { src: require("../../${file}") as number, secs: ${mp3Seconds(new Uint8Array(readFileSync(file)))} },`);
  }
  for (const old of readdirSync(FOLDER)) if (!used.has(old)) unlinkSync(`${FOLDER}/${old}`);
  writeFileSync("src/tour/lines.ts", `/** Written by scripts/make-runner.mts. What Runner says, spoken by Sarvam Bulbul. */\nexport const LINES: Record<string, { src: number; secs: number }> = {\n${rows.join("\n")}\n};\n`);
  console.log(rows.length, "lines");
}
