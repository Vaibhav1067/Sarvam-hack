/** The public demo: one episode per language, made once and served as a file. */
import { EpisodeResponse, type Episode, type Language } from "../contract";
import { isLanguage } from "./languages";

export type DemoEpisodes = Partial<Record<Language, Episode>>;

const SAMPLE_LANGUAGES: Language[] = ["hi-IN", "ta-IN", "en-IN"];

async function published(): Promise<DemoEpisodes> {
  const response = await fetch("/demo/episode.json");
  if (!response.ok) return {};
  const file = (await response.json()) as Record<string, unknown>;
  const found: DemoEpisodes = {};
  for (const [language, value] of Object.entries(file)) {
    const parsed = EpisodeResponse.safeParse(value);
    if (isLanguage(language) && parsed.success) found[language] = parsed.data.episode;
  }
  return found;
}

export async function loadDemo(): Promise<DemoEpisodes> {
  const real = await published().catch((): DemoEpisodes => ({}));
  if (Object.keys(real).length > 0) return real;
  const { mockEpisode } = await import("../mocks");
  return Object.fromEntries(SAMPLE_LANGUAGES.map((language) => [language, mockEpisode(language).episode]));
}
