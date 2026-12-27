/** Says it instead of typing it: one press records, the next one stops, and Sarvam Dictate gives the tidy words. */
import { useCallback, useEffect, useRef, useState } from "react";
import { ask } from "./ask";
import { toBase64 } from "./bytes";
import { useNote } from "./recorder";
import { pass } from "./store";

export function useSay(onSaid: (text: string, lang: string | null) => void) {
  const note = useNote(), [busy, setBusy] = useState(false), [problem, setProblem] = useState<string | null>(null), done = useRef(onSaid);
  useEffect(() => { done.current = onSaid; });
  const { take } = note;
  useEffect(() => {
    if (!take) return;
    let alive = true;
    void (async () => {
      setBusy(true);
      try {
        const { text, lang } = await ask.dictate(await pass(), { audio: toBase64(take.bytes), type: take.type });
        if (alive) done.current(text, lang);
      } catch (error) { if (alive) setProblem(error instanceof Error ? error.message : "That did not work. Please try again."); } finally { if (alive) setBusy(false); }
    })();
    return () => { alive = false; };
  }, [take]);
  const { state, start, stop } = note;
  const press = useCallback(() => { setProblem(null); void (state === "on" ? stop() : start()); }, [start, state, stop]);
  return { on: state === "on", busy, problem: problem ?? note.problem, press };
}
