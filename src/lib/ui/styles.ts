/** Class names for the controls, so a link and a button can look the same. */

const base =
  "inline-flex min-h-15 cursor-pointer items-center justify-center gap-2.5 rounded-full px-7 py-2 text-center " +
  "font-display text-xl leading-tight font-bold disabled:cursor-not-allowed disabled:opacity-45";

export const keyButton = `${base} bg-ink text-white active:not-disabled:bg-ink-soft`;
export const quietButton = `${base} border-2 border-ink bg-white text-ink active:not-disabled:bg-line`;
export const callButton = `${base} bg-call text-white`;
export const textLink =
  "inline-flex min-h-14 cursor-pointer items-center font-semibold text-ink underline decoration-2 underline-offset-4";
export const field =
  "block w-full min-h-14 rounded-xl border-2 border-ink-soft bg-white px-4 py-2 text-lg text-ink " +
  "placeholder:text-ink-soft aria-invalid:border-problem";
