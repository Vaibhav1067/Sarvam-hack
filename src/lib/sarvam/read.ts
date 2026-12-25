import "server-only";
import type { SarvamAI } from "sarvamai";
import { callSarvam } from "./client";
import { checkCredits, logUsage } from "./credits";
import { cost } from "./prices";

type Photo = { bytes: Uint8Array; contentType: string; extension: string; noteId: string; familyId: string };

/**
 * Hands a photo to Document AI and returns the job that is reading it. No language is sent,
 * so it finds its own: an old letter is often not in the language of the person sharing it.
 */
export async function startReading({ bytes, contentType, extension, noteId, familyId }: Photo): Promise<string> {
  await checkCredits();
  const job = await callSarvam((client, options) =>
    client.docAi.parse({
      file: [{ data: bytes, filename: `letter.${extension}`, contentType }],
      output_format: "md",
      content_type: "mixed",
      auto_orient: true,
      // A second try of the same request gives back the same job, so it is paid for once.
      "Idempotency-Key": noteId,
    }, options));
  // A photo is one page.
  await logUsage("read", familyId, cost.read(1));
  return job.job_id;
}

export type Reading = { state: "running" } | { state: "failed" } | { state: "read"; text: string };

/** Tables come back as HTML and headings as Markdown. Only the words are wanted. */
const plain = (text: string) =>
  text.replace(/<\/?[a-z][^<>]*>/gi, " ").replace(/^#+\s*/gm, "").replace(/[^\S\n]+/g, " ").trim();

function wordsOf({ documents }: SarvamAI.DocAiParseResults): string {
  const pages = documents.flatMap((file) => (file.pages ?? []).toSorted((a, b) => (a.page_num ?? 0) - (b.page_num ?? 0)));
  const blocks = pages.flatMap((page) =>
    (page.blocks ?? []).toSorted((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)));
  return blocks.map((block) => plain(block.text ?? "")).filter(Boolean).join("\n");
}

/** One look at a job. Looking costs nothing. */
export async function checkReading(jobId: string): Promise<Reading> {
  const job = await callSarvam((client, options) => client.docAi.getStatus(jobId, {}, options));
  if (job.status === "failed" || job.status === "rejected") return { state: "failed" };
  if (job.status !== "completed" && job.status !== "partially_completed") return { state: "running" };
  const results = await callSarvam((client, options) => client.docAi.getResults(jobId, {}, options));
  return { state: "read", text: wordsOf(results as SarvamAI.DocAiParseResults) };
}
