/**
 * What each call costs, in credits, taking one credit as one rupee.
 *
 * ESTIMATES. Copied from https://docs.sarvam.ai/api/getting-started/pricing.md on
 * Dec 25, 2026 (pay as you go, without GST). Compare them with the usage page on the Indus
 * dashboard and correct them here. Nothing else in the code holds a price.
 */
const PRICES = {
  /** Saaras, per minute of audio, billed by the second. */
  transcribe: 0.49 / 60,
  /** Mayura and Sarvam Translate, per 1,000 characters. */
  translate: 2 / 1_000,
  /** Bulbul v4 Flash, per 1,000 characters. */
  speak: 2 / 1_000,
  /** Dictate, per minute of audio. */
  dictate: 0.5 / 60,
  /** Document AI Parse, per page. */
  read: 0.5,
  /** Sarvam Prism, per million tokens read. Its answers are free. */
  decide: 4 / 1_000_000,
  /** EmbeddingGemma 2 in Token Factory, per million tokens. */
  embed: 2 / 1_000_000,
  /** Dubbing, per minute of video and per language. */
  dub: 40 / 60,
  /** Sarvam 105B, per million tokens. Reasoning is billed as output. */
  chatInput: 10 / 1_000_000,
  chatOutput: 25 / 1_000_000,
} as const;

export type Product = "transcribe" | "translate" | "speak" | "chat" | "dictate" | "read" | "decide" | "embed" | "dub";
export type Cost = { units: number; credits: number };

export const cost = {
  transcribe: (seconds: number): Cost => ({ units: seconds, credits: seconds * PRICES.transcribe }),
  translate: (characters: number): Cost => ({ units: characters, credits: characters * PRICES.translate }),
  speak: (characters: number): Cost => ({ units: characters, credits: characters * PRICES.speak }),
  dictate: (seconds: number): Cost => ({ units: seconds, credits: seconds * PRICES.dictate }),
  read: (pages: number): Cost => ({ units: pages, credits: pages * PRICES.read }),
  decide: (tokens: number): Cost => ({ units: tokens, credits: tokens * PRICES.decide }),
  embed: (tokens: number): Cost => ({ units: tokens, credits: tokens * PRICES.embed }),
  dub: (seconds: number, languages: number): Cost => ({
    units: seconds * languages,
    credits: seconds * languages * PRICES.dub,
  }),
  chat: (input: number, output: number): Cost => ({
    units: input + output,
    credits: input * PRICES.chatInput + output * PRICES.chatOutput,
  }),
};
