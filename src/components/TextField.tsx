import { useId } from "react";
import { field } from "@/lib/ui/styles";

type Props = Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  label: string;
  hint?: string;
  error?: string;
  onChange: (value: string) => void;
};

export function TextField({ label, hint, error, onChange, ...input }: Props) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].join(" ").trim();
  return (
    <div>
      <label htmlFor={id} className="block font-display text-xl font-bold">
        {label}
      </label>
      {hint ? (
        <p id={`${id}-hint`} className="text-ink-soft">
          {hint}
        </p>
      ) : null}
      <input
        {...input}
        id={id}
        className={`${field} mt-1`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1 font-semibold text-problem">
          {error}
        </p>
      ) : null}
    </div>
  );
}
