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
  /** Sarvam 105B, per million tokens. Reasoning is billed as output. */
  chatInput: 10 / 1_000_000,
  chatOutput: 25 / 1_000_000,
} as const;

export type Product = "transcribe" | "translate" | "speak" | "chat";
export type Cost = { units: number; credits: number };

export const cost = {
  transcribe: (seconds: number): Cost => ({ units: seconds, credits: seconds * PRICES.transcribe }),
  translate: (characters: number): Cost => ({ units: characters, credits: characters * PRICES.translate }),
  speak: (characters: number): Cost => ({ units: characters, credits: characters * PRICES.speak }),
  chat: (input: number, output: number): Cost => ({
    units: input + output,
    credits: input * PRICES.chatInput + output * PRICES.chatOutput,
  }),
};
