import Link from "next/link";
import { ArrowBackIcon } from "./icons";

type Props = {
  children: React.ReactNode;
  /** Cloth for getting things done, teak for listening and speaking. */
  surface?: "cloth" | "teak";
  back?: { href: string; label: string };
  wide?: boolean;
};

/** The frame every page sits in: the top of the cabinet, then the page. */
export function Screen({ children, surface = "cloth", back, wide = false }: Props) {
  const width = wide ? "max-w-5xl" : "max-w-xl";
  return (
    <div className={`flex min-h-dvh flex-col ${surface === "teak" ? "on-teak" : "on-cloth"}`}>
      <header className="on-teak border-b-4 border-brass">
        <div className={`mx-auto flex min-h-16 w-full items-center justify-between gap-3 px-4 ${width}`}>
          <Link href="/" className="flex min-h-14 items-center font-display text-2xl font-extrabold text-brass [font-stretch:122%]">
            Ghar FM
          </Link>
          {back ? (
            <Link href={back.href} className="flex min-h-14 items-center gap-2 font-semibold text-cream">
              <ArrowBackIcon />
              {back.label}
            </Link>
          ) : null}
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-4 pt-6 pb-16 ${width}`}>{children}</main>
    </div>
  );
}
