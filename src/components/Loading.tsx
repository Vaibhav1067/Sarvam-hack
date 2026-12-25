/** A small lit lamp while something is on its way. */
export function Loading({ children = "Tuning in" }: { children?: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-3 py-6 text-ink-soft">
      <span aria-hidden className="size-4 animate-pulse rounded-full bg-problem" />
      {children}
    </p>
  );
}
