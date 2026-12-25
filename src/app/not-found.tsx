import Link from "next/link";
import { Screen } from "@/components/Screen";
import { keyButton, quietButton } from "@/lib/ui/styles";

export default function NotFound() {
  return (
    <Screen>
      <div className="space-y-4 text-center">
        {/* Two voices that missed each other. */}
        <div aria-hidden className="flex justify-center gap-6 py-4">
          <span className="size-24 rounded-full bg-pink" />
          <span className="size-24 rounded-full border-4 border-dashed border-ink-soft" />
        </div>
        <h1>We could not find that page</h1>
        <p className="text-ink-soft">This page does not exist, or the link is old.</p>
        <Link href="/room" className={`${keyButton} w-full`}>
          Go to your family
        </Link>
        <Link href="/" className={`${quietButton} w-full`}>
          Go to the front page
        </Link>
      </div>
    </Screen>
  );
}
