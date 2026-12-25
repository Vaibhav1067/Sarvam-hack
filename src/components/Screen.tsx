import Link from "next/link";
import { ArrowBackIcon } from "./icons";
import { Logo } from "./Logo";

type Props = {
  children: React.ReactNode;
  back?: { href: string; label: string };
  wide?: boolean;
};

/** The frame every page sits in. */
export function Screen({ children, back, wide = false }: Props) {
  const width = wide ? "max-w-5xl" : "max-w-xl";
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className={`mx-auto flex min-h-16 w-full items-center justify-between gap-3 px-5 ${width}`}>
        <Link href="/" className="flex min-h-14 items-center">
          <Logo />
        </Link>
        {back ? (
          <Link href={back.href} className="flex min-h-14 items-center gap-2 font-semibold">
            <ArrowBackIcon />
            {back.label}
          </Link>
        ) : null}
      </header>
      <main className={`mx-auto w-full flex-1 px-5 pt-3 pb-16 ${width}`}>{children}</main>
    </div>
  );
}
