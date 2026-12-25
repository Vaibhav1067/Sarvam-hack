import { useId } from "react";

export type Choice<T extends string> = { value: T; title: string; detail?: string; lang?: string };

type Props<T extends string> = {
  legend: string;
  hint?: string;
  error?: string;
  choices: Choice<T>[];
  value: T | "";
  onChange: (value: T) => void;
  columns?: string;
  /** Yellow is only for the listener's own language. Every other answer is marked in ink. */
  tone?: "yours" | "ink";
};

const chosen = {
  yours: "has-checked:border-yours has-checked:bg-yours",
  ink: "has-checked:border-ink has-checked:bg-ink has-checked:text-white",
};

/** Large tappable answers. Underneath they are ordinary radio buttons, so keyboards work. */
export function ChoiceGroup<T extends string>({
  legend,
  hint,
  error,
  choices,
  value,
  onChange,
  columns = "grid-cols-2 sm:grid-cols-3",
  tone = "ink",
}: Props<T>) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].join(" ").trim();
  return (
    <fieldset aria-describedby={describedBy || undefined} aria-invalid={error ? true : undefined}>
      <legend className="font-display text-xl font-bold">{legend}</legend>
      {hint ? (
        <p id={`${id}-hint`} className="text-ink-soft">
          {hint}
        </p>
      ) : null}
      <div className={`mt-2 grid gap-2 ${columns}`}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className={`flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-full border-2 border-ink-soft bg-white px-3 py-1.5 text-center text-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink ${chosen[tone]}`}
          >
            <input
              type="radio"
              name={id}
              value={choice.value}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              className="sr-only"
            />
            <span lang={choice.lang} className="font-display text-xl leading-tight font-bold">
              {choice.title}
            </span>
            {choice.detail ? <span className="text-[1.0625rem] leading-tight">{choice.detail}</span> : null}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 font-semibold text-problem">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
