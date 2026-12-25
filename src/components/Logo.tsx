/** Two voices that overlap, then the name. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-2xl font-extrabold tracking-tight">
      <span aria-hidden className="isolate flex">
        <span className="size-6 rounded-full bg-pink mix-blend-multiply" />
        <span className="-ml-2.5 size-6 rounded-full bg-yours mix-blend-multiply" />
      </span>
      Ghar FM
    </span>
  );
}
