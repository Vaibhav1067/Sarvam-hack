/** A page in someone's own words, and the listener's language lying over it. */
import type { Language } from "@/lib/contract";
import type { VoiceColour } from "@/lib/ui/circles";
import { LANGUAGE_INFO } from "@/lib/ui/languages";

type Props = { colour: VoiceColour; language: Language };

export function LetterDrawing({ colour, language }: Props) {
  // A page in another script than the listener's, so that the picture tells the story.
  const [script, lines] =
    language === "hi-IN"
      ? (["ta-IN", ["அன்புள்ள மீரா,", "மாங்காய்", "ஊறுகாய்"]] as const)
      : (["hi-IN", ["प्रिय मीरा,", "आम का", "अचार"]] as const);
  return (
    <div aria-hidden className="relative isolate mx-auto h-44 w-64">
      <p lang={script} className={`absolute top-0 left-6 h-44 w-36 -rotate-3 px-4 py-5 text-left font-display text-xl leading-snug font-bold ${colour}`}>
        {lines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
      <span
        lang={language}
        className="absolute right-4 bottom-1 grid size-28 place-items-center rounded-full bg-yours font-display text-5xl leading-none! font-bold mix-blend-multiply"
      >
        {LANGUAGE_INFO[language].letter}
      </span>
    </div>
  );
}
