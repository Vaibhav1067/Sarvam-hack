import type { Metadata } from "next";
import { FamilyForm } from "@/components/FamilyForm";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Start a family" };

export default function StartPage() {
  return (
    <Screen back={{ href: "/", label: "Home" }}>
      <h1>Start a family</h1>
      <p className="mt-2 mb-7 text-ink-soft">
        You go first. After this you get a code to send to everyone at home.
      </p>
      <FamilyForm mode="start" />
    </Screen>
  );
}
