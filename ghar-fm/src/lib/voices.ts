/** Written by scripts/make-voices.mts. The sample show in every listening language, spoken by Sarvam Bulbul. */
import type { Lang } from "./languages";

type Line = { src: number; secs: number; text: string };
export const VOICES: Partial<Record<Lang, { host: Line[]; items: (Line | null)[] }>> = {};
