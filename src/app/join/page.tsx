import type { Metadata } from "next";
import { FamilyForm } from "@/components/FamilyForm";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Join your family" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ code?: string | string[] }> }) {
  const { code } = await searchParams;
  return (
    <Screen back={{ href: "/", label: "Home" }}>
      <h1>Join your family</h1>
      <p className="mt-2 mb-7 text-ink-soft">A few questions, then you are on the radio.</p>
      <FamilyForm mode="join" initialCode={typeof code === "string" ? code.toUpperCase() : ""} />
    </Screen>
  );
}
