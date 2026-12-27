/** The family's own texts in the reader's language: the title of a show, the reason to call, what somebody said. */
import { useEffect } from "react";
import { ask } from "./ask";
import type { Show } from "./family";
import type { Lang } from "./languages";
import { pass, useStore } from "./store";
import { knows, learn, useWordsVersion } from "./words";

const asked = new Set<string>();
async function fetchWords(texts: string[], lang: Lang) {
  const names = texts.map((text) => `${lang}/${text}`);
  names.forEach((name) => asked.add(name));
  try {
    const reply = await ask.words(await pass(), texts, lang);
    learn(lang, Object.fromEntries(texts.map((text, i) => [text, reply.texts[i] ?? text])));
  } catch {
    // The English stays for now. The next screen asks again.
    names.forEach((name) => asked.delete(name));
  }
}
/** Shows these English texts in the listener's language as soon as they are ready. Returns a number that changes then. */
export function useOwnWords(texts: string[]): number {
  const lang = useStore((s) => s.me.lang), version = useWordsVersion(), all = JSON.stringify([...new Set(texts.filter(Boolean))]);
  useEffect(() => {
    if (lang === "en-IN") return;
    const missing = (JSON.parse(all) as string[]).filter((text) => !knows(lang, text) && !asked.has(`${lang}/${text}`)).slice(0, 12);
    if (missing.length) void fetchWords(missing, lang);
  }, [all, lang, version]);
  return version;
}
export const textsOf = (show: Show) => (show.sample ? [] : [show.title, show.call.reason, show.call.question]);
