"use client";

import type { Language } from "@/lib/contract";
import { LANGUAGE_INFO } from "@/lib/ui/languages";

type Props = {
  label: string;
  languages: Language[];
  selected: Language;
  onSelect: (language: Language) => void;
};

/** The language being listened in is yellow, as it is everywhere else. */
export function LanguagePicker({ label, languages, selected, onSelect }: Props) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {languages.map((language) => {
        const { own, english } = LANGUAGE_INFO[language];
        const chosen = language === selected;
        return (
          <button
            key={language}
            type="button"
            aria-pressed={chosen}
            onClick={() => chosen || onSelect(language)}
            className={`min-h-12 cursor-pointer rounded-full px-5 font-display text-lg font-bold ${
              chosen ? "bg-yours" : "border-2 border-line"
            }`}
          >
            <span lang={language}>{own}</span>
            {language === "en-IN" ? null : <span className="sr-only">, {english}</span>}
          </button>
        );
      })}
    </div>
  );
}
