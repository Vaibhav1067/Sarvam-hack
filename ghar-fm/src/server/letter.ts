/** Sarvam Document AI: finds the words in a photo of an old letter. */
import { ask, fileForm, Refused } from "./sarvam";

const LONGEST_WAIT = 45_000;
type Block = { text?: string; reading_order?: number };
type Results = { documents?: { pages?: { page_num?: number; blocks?: Block[] }[] }[] };

/** Tables come back as HTML and headings as Markdown. Only the words are wanted. */
const plain = (text: string) => text.replace(/<\/?[a-z][^<>]*>/gi, " ").replace(/^#+\s*/gm, "").replace(/[^\S\n]+/g, " ").trim();
const wordsOf = ({ documents = [] }: Results) =>
  documents.flatMap((file) => [...(file.pages ?? [])].sort((a, b) => (a.page_num ?? 0) - (b.page_num ?? 0)))
    .flatMap((page) => [...(page.blocks ?? [])].sort((a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)))
    .map((block) => plain(block.text ?? "")).filter(Boolean).join("\n");

/** A line on paper ends where the paper ends, not where the sentence does. */
const joined = (text: string) => text.split(/\n\s*\n/).map((part) => part.replace(/\s*\n\s*/g, " ")).join("\n");

export async function readLetter(photo: Uint8Array<ArrayBuffer>, type: string): Promise<string> {
  const form = fileForm(photo, type);
  form.append("output_format", "md");
  form.append("content_type", "mixed");
  form.append("auto_orient", "true");
  // A second try of the same request gives back the same job, so it is paid for once.
  const { job_id: job } = await ask<{ job_id: string }>("/doc-ai/v1/job/parse", form, { headers: { "Idempotency-Key": crypto.randomUUID() } });
  for (const from = Date.now(); Date.now() - from < LONGEST_WAIT; ) {
    await new Promise((done) => setTimeout(done, 1500));
    const { status } = await ask<{ status: string }>(`/doc-ai/v1/job/${encodeURIComponent(job)}/status`);
    if (status === "failed" || status === "rejected") break;
    if (status === "completed" || status === "partially_completed") return joined(wordsOf(await ask<Results>(`/doc-ai/v1/job/${encodeURIComponent(job)}/results`)));
  }
  throw new Refused("We could not read that photo. Try again with a clear, bright one.", 422);
}

/** Cuts a long letter where a sentence ends, so that the show stays short. */
export function shorten(text: string, most = 600): string {
  if (text.length <= most) return text;
  const cut = text.slice(0, most), end = Math.max(...[".", "।", "?", "!", "\n"].map((mark) => cut.lastIndexOf(mark)));
  return (end > most / 3 ? cut.slice(0, end + 1) : cut).trim();
}
