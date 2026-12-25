import type { Metadata } from "next";
import { RecordScreen } from "@/components/record/RecordScreen";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Record" };

export default function RecordPage() {
  return (
    <Screen surface="teak" back={{ href: "/room", label: "Family" }}>
      <RecordScreen />
    </Screen>
  );
}
