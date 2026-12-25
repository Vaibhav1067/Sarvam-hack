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
      <div>
        <h1>Which language do you want to hear?</h1>
        <p className="mt-3">
          Three people in an invented family left voice notes, each in their own language. You hear all of them in
          yours. The voices in this demo are made by AI.
        </p>
        <div className="mt-6 grid gap-3">
          {languages.map((one) => (
            <button
              key={one}
              type="button"
              className="flex min-h-24 cursor-pointer items-center gap-5 rounded-full bg-yours pr-8 pl-4 text-left"
              onClick={() => setLanguage(one)}
            >
              <span aria-hidden lang={one} className="grid size-16 shrink-0 place-items-center rounded-full bg-white font-display text-3xl font-bold">
                {LANGUAGE_INFO[one].letter}
              </span>
              <span>
                <span lang={one} className="block font-display text-3xl leading-tight! font-bold">
                  {LANGUAGE_INFO[one].own}
                </span>
                {one === "en-IN" ? null : <span className="block text-base">{LANGUAGE_INFO[one].english}</span>}
              </span>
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
