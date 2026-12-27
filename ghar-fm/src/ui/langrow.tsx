/** The languages, each in its own letters. A tap turns the whole app into it. */
import { useState } from "react";
import { View } from "react-native";
import { LANG_CODES, LANGS, type Lang } from "../lib/languages";
import { setMe, useStore } from "../lib/store";
import { Chips } from "./kit";

const FIRST: Lang[] = ["en-IN", "hi-IN", "ta-IN"], MORE = "more";
export function LangRow({ all }: { all?: boolean }) {
  const lang = useStore((s) => s.me.lang), [open, setOpen] = useState(false), whole = all || open;
  // Folded, it always shows the one that is chosen.
  const shown = whole ? LANG_CODES : FIRST.includes(lang) ? FIRST : [...FIRST.slice(0, LANGS[lang].own.length > 6 ? 1 : 2), lang];
  const options: { value: Lang | typeof MORE; label: string }[] = shown.map((value) => ({ value, label: LANGS[value].own }));
  if (!whole) options.push({ value: MORE, label: `+${LANG_CODES.length - shown.length}` });
  return <View><Chips raw options={options} on={[lang]} onPick={(value) => { if (value === MORE) setOpen(true); else { setOpen(false); setMe({ lang: value }); } }} /></View>;
}
