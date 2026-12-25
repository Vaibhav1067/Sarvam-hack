import type { Metadata } from "next";
import { FamilyForm } from "@/components/FamilyForm";
import { Gathering } from "@/components/MemberCircle";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Start a family" };

export default function StartPage() {
  return (
    <Screen back={{ href: "/", label: "Home" }}>
      <div className="mb-9 text-center">
        <Gathering filled={1} />
        <h1 className="mt-4">Start a family</h1>
        <p className="mt-2 text-balance text-ink-soft">
          You go first. After this you get a code to send to everyone at home.
        </p>
      </div>
      <FamilyForm mode="start" />
    </Screen>
  );
}
