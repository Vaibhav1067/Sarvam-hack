// Two voices that come together while something is on its way. Still, they already overlap.
const meet = "@keyframes meet { 0%, 100% { translate: -45% 0 } 50% { translate: 20% 0 } }";
const circle = "size-6 rounded-full mix-blend-multiply";

export function Loading({ children = "One moment" }: { children?: React.ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-4 py-6 text-ink-soft">
      <style href="ghar-meet" precedence="default">
        {meet}
      </style>
      <span aria-hidden className="isolate flex shrink-0 pr-1 pl-2">
        <span className={`${circle} animate-[meet_1.6s_ease-in-out_infinite] bg-pink`} />
        <span className={`${circle} -ml-2.5 bg-yours`} />
      </span>
      {children}
    </p>
  );
}
