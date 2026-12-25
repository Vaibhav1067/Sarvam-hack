/** The geometry of the tuning glass, kept apart from the drawing so it can be tested. */
import { LANGUAGES, type Language, type Segment } from "../contract";
import { isLanguage } from "./languages";

export type Station = { language: Language; /** 0 is the left edge, 1 the right. */ x: number; row: number };

/**
 * Stations are spread evenly. Like the bands on a real dial they are staggered over rows,
 * so that all nine scripts fit a narrow phone without touching each other.
 */
export function layoutStations(languages: Language[]): { rows: number; stations: Station[] } {
  const count = languages.length;
  const rows = count > 6 ? 3 : count > 3 ? 2 : 1;
  const inset = count > 3 ? 0.11 : 0.18;
  const step = count > 1 ? (1 - 2 * inset) / (count - 1) : 0;
  return {
    rows,
    stations: languages.map((language, i) => ({
      language,
      x: count === 1 ? 0.5 : inset + i * step,
      row: i % rows,
    })),
  };
}

export function stationsFor(members: { language: Language }[]): Language[] {
  const spoken = new Set(members.map((member) => member.language));
  return LANGUAGES.filter((language) => spoken.has(language));
}

export function speakerOrListener(
  segment: Pick<Segment, "kind" | "audioLanguage"> | null,
  listener: Language,
  stations: Language[],
): Language {
  const spoken = segment?.kind === "original_voice" ? segment.audioLanguage : null;
  return isLanguage(spoken) && stations.includes(spoken) ? spoken : listener;
}
