import type { Metadata } from "next";
import { EpisodeScreen } from "@/components/episode/EpisodeScreen";
import { Screen } from "@/components/Screen";
import { isLanguage } from "@/lib/ui/languages";

export const metadata: Metadata = { title: "Listen" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
};

export default async function EpisodePage({ params, searchParams }: Props) {
  const [{ id }, { lang }] = await Promise.all([params, searchParams]);
  return (
    <Screen surface="teak" back={{ href: "/room", label: "Family" }}>
      <EpisodeScreen key={id} id={id} initialLanguage={isLanguage(lang) ? lang : null} />
    </Screen>
  );
}
