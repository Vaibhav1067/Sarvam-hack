"use client";

/** One tap to choose a language, one tap to play. */
import Link from "next/link";
import { useCallback, useState } from "react";
import { LANGUAGES, type Language } from "@/lib/contract";
import { loadDemo } from "@/lib/ui/demo";
import { LANGUAGE_INFO } from "@/lib/ui/languages";
import { keyButton, textLink } from "@/lib/ui/styles";
import { useResource } from "@/lib/ui/useResource";
import { EpisodePlayer } from "./EpisodePlayer";
import { Loading } from "./Loading";
import { Notice } from "./Notice";

export function DemoScreen({ hasCall }: { hasCall: boolean }) {
  const demo = useResource(loadDemo);
  const [language, setLanguage] = useState<Language | null>(null);
  const episode = language ? demo.data?.[language] : undefined;
  const refresh = useCallback(async () => (await loadDemo())[language!]!, [language]);

  if (!demo.data) {
    return demo.error ? (
      <Notice
        tone="problem"
        action={
          <button type="button" className={keyButton} onClick={demo.reload}>
            Try again
          </button>
        }
      >
        The demo did not load. Check the network and try again.
      </Notice>
    ) : (
      <Loading>Tuning in to the demo</Loading>
    );
  }

  const languages = LANGUAGES.filter((one) => demo.data?.[one]);

  if (!episode) {
    return (
      <div className="text-center">
        <h1>Which language do you want to hear?</h1>
        <p className="mt-2 text-fg-soft">
          An invented family recorded voice notes, each in their own language. You hear all of them in yours.
        </p>
        <div className="mt-6 grid gap-4">
          {languages.map((one) => (
            <button key={one} type="button" className={`${keyButton} min-h-24! flex-col gap-0`} onClick={() => setLanguage(one)}>
              <span lang={one} className="text-4xl">
                {LANGUAGE_INFO[one].own}
              </span>
              {one === "en-IN" ? null : <span className="text-lg">{LANGUAGE_INFO[one].english}</span>}
            </button>
          ))}
        </div>
        {hasCall ? (
          <Link href="/demo/call" className={`${textLink} mt-6`}>
            Hear how we phone someone without a smartphone
          </Link>
        ) : null}
      </div>
    );
  }

  return <EpisodePlayer episode={episode} languages={languages} onLanguage={setLanguage} refresh={refresh} isDemo />;
}
