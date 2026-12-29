/** The languages, each in its own letters. A tap turns the whole app into it. */
import { useState } from "react";
import { View } from "react-native";
import { LANG_CODES, LANGS, type Lang } from "../lib/languages";
import { setMe, useStore } from "../lib/store";
import { Chips } from "./kit";
import { useScreen, widthOf } from "./theme";

const FIRST: Lang[] = ["en-IN", "hi-IN", "ta-IN"], MORE = "more";
export function LangRow({ all }: { all?: boolean }) {
  const lang = useStore((s) => s.me.lang), [open, setOpen] = useState(false), whole = all || open;
  const { w } = useScreen();
  // Folded, it always shows the one that is chosen.
  let shown = whole ? LANG_CODES : FIRST.includes(lang) ? FIRST : [...FIRST.slice(0, LANGS[lang].own.length > 6 ? 1 : 2), lang];
  // On a small phone one language less, so that the last button does not drop to a line of its own.
  const long = (list: Lang[]) => list.reduce((sum, code) => sum + widthOf(LANGS[code].own) * 12 + 42, 58);
  while (!whole && shown.length > 2 && long(shown) > w - 74) shown = shown.filter((code) => code !== shown.findLast((one) => one !== lang));
  const options: { value: Lang | typeof MORE; label: string }[] = shown.map((value) => ({ value, label: LANGS[value].own }));
  if (!whole) options.push({ value: MORE, label: `+${LANG_CODES.length - shown.length}` });
  return <View><Chips raw options={options} on={[lang]} onPick={(value) => { if (value === MORE) setOpen(true); else { setOpen(false); setMe({ lang: value }); } }} /></View>;
}
