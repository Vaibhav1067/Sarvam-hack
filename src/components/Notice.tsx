type Props = {
  /** "problem" interrupts a screen reader. "news" waits its turn. */
  tone?: "problem" | "news";
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
};

/** A message with what to do next. */
export function Notice({ tone = "news", title, children, action }: Props) {
  const colour = tone === "problem" ? "border-needle" : "border-brass-deep";
  return (
    <div
      role={tone === "problem" ? "alert" : "status"}
      className={`on-cloth rounded-lg border-2 border-l-8 px-4 py-3 ${colour}`}
    >
      {title ? <p className="font-display text-xl font-bold">{title}</p> : null}
      <div>{children}</div>
      {action ? <div className="mt-3 flex flex-wrap gap-3">{action}</div> : null}
    </div>
  );
}
