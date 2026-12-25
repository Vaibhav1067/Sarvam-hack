import type { VoiceColour } from "@/lib/ui/circles";

/** A person's colour as a ring, written out because Tailwind reads class names from the source. */
export const RING: Record<VoiceColour, { border: string; stroke: string }> = {
  "bg-pink": { border: "border-pink", stroke: "stroke-pink" },
  "bg-green": { border: "border-green", stroke: "stroke-green" },
  "bg-orange": { border: "border-orange", stroke: "stroke-orange" },
  "bg-orchid": { border: "border-orchid", stroke: "stroke-orchid" },
};
