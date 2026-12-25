type Props = {
  /** "problem" interrupts a screen reader. "news" waits its turn. */
  tone?: "problem" | "news";
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
};

/** A message with what to do next. */
export function Notice({ tone = "news", title, children, action }: Props) {
  const problem = tone === "problem";
  return (
    <div role={problem ? "alert" : "status"} className={`rounded-3xl px-5 py-4 ${problem ? "bg-problem/8" : "bg-line/50"}`}>
      {title ? (
        <p className={`font-display text-xl font-bold ${problem ? "text-problem" : ""}`}>{title}</p>
      ) : null}
      <div>{children}</div>
      {action ? <div className="mt-3 flex flex-wrap gap-3">{action}</div> : null}
    </div>
  );
}
