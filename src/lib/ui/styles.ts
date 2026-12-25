/** Class names for the controls, so a link and a button can look the same. */

// Keys that travel down when pressed, like the piano keys on a valve radio.
const base =
  "inline-flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-xl px-5 py-2 text-center " +
  "font-display text-xl leading-tight font-semibold disabled:cursor-not-allowed disabled:opacity-55";
const travel = "active:not-disabled:translate-y-[3px] active:not-disabled:shadow-none";

export const keyButton = `${base} ${travel} bg-[var(--key)] text-[var(--key-fg)] shadow-[0_4px_0_var(--key-edge)]`;
export const quietButton = `${base} border-2 border-current bg-transparent text-fg`;
export const callButton = `${base} ${travel} bg-call text-cream shadow-[0_5px_0_var(--color-call-edge)]`;
export const textLink =
  "inline-flex min-h-14 cursor-pointer items-center font-semibold text-accent underline underline-offset-4";
export const field =
  "block w-full min-h-14 rounded-lg border-2 border-ink-soft bg-paper px-4 py-2 text-lg text-ink " +
  "placeholder:text-ink-soft aria-invalid:border-needle";
