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
}: Props<T>) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].join(" ").trim();
  return (
    <fieldset aria-describedby={describedBy || undefined} aria-invalid={error ? true : undefined}>
      <legend className="font-display text-xl font-bold">{legend}</legend>
      {hint ? (
        <p id={`${id}-hint`} className="text-fg-soft">
          {hint}
        </p>
      ) : null}
      <div className={`mt-2 grid gap-2 ${columns}`}>
        {choices.map((choice) => (
          <label
            key={choice.value}
            className="flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-ink-soft bg-paper px-2 py-2 text-center text-ink has-checked:border-teak has-checked:bg-teak has-checked:text-cream has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-brass-deep"
          >
            <input
              type="radio"
              name={id}
              value={choice.value}
              checked={value === choice.value}
              onChange={() => onChange(choice.value)}
              className="sr-only"
            />
            <span lang={choice.lang} className="font-display text-xl font-semibold">
              {choice.title}
            </span>
            {choice.detail ? <span className="text-base leading-tight">{choice.detail}</span> : null}
          </label>
        ))}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1 font-semibold text-needle">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
