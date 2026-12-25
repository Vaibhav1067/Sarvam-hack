import type { Metadata } from "next";
import { LetterScreen } from "@/components/letter/LetterScreen";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Share a letter" };

export default function LetterPage() {
  return (
    <Screen back={{ href: "/room", label: "Family" }}>
      <LetterScreen />
    </Screen>
  );
}
