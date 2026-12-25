import { Sparrow } from "./Sparrow";

/** The house sparrow, then the name. */
export function Logo() {
  return (
    <span className="flex shrink-0 items-center gap-2 whitespace-nowrap font-display text-2xl font-extrabold tracking-tight">
      <Sparrow className="h-8 w-10 shrink-0" />
      Ghar FM
    </span>
  );
}
