import Link from "next/link";
import { Screen } from "@/components/Screen";
import { keyButton, quietButton } from "@/lib/ui/styles";

export default function NotFound() {
  return (
    <Screen surface="teak">
      <div className="space-y-4 text-center">
        <h1>Nothing on this station</h1>
        <p className="text-fg-soft">This page does not exist, or the link is old. Tune back to one that works.</p>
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
