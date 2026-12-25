import Link from "next/link";
import type { ApiError } from "@/lib/api";
import { keyButton, quietButton } from "@/lib/ui/styles";
import { Notice } from "./Notice";

/** What a family screen shows when it cannot load the family. */
export function FamilyProblem({ error, retry }: { error: ApiError; retry: () => void }) {
  if (error.code === "not_signed_in") {
    return (
      <Notice
        title="Join your family first"
        action={
          <>
            <Link href="/join" className={keyButton}>
              Join with a code
            </Link>
            <Link href="/start" className={quietButton}>
              Start a family
            </Link>
          </>
        }
      >
        This phone is not part of a family yet.
      </Notice>
    );
  }
  return (
    <Notice
      tone="problem"
      action={
        <button type="button" className={keyButton} onClick={retry}>
          Try again
        </button>
      }
    >
      {error.message}
    </Notice>
  );
}
