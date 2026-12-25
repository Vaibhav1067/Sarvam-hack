import type { Metadata } from "next";
import { FamilyForm } from "@/components/FamilyForm";
import { Gathering } from "@/components/MemberCircle";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Join your family" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  return (
    <Screen back={{ href: "/", label: "Home" }}>
      <div className="mb-9 text-center">
        <Gathering filled={3} />
        <h1 className="mt-4">Join your family</h1>
        <p className="mt-2 text-balance text-ink-soft">
          A few questions, and your circle joins theirs.
        </p>
      </div>
      <FamilyForm mode="join" initialCode={typeof code === "string" ? code.toUpperCase() : ""} />
    </Screen>
  );
}
