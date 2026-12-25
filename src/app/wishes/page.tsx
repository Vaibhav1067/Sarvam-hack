import type { Metadata } from "next";
import { Screen } from "@/components/Screen";
import { WishesScreen } from "@/components/wishes/WishesScreen";

export const metadata: Metadata = { title: "Video wishes" };

export default function WishesPage() {
  return (
    <Screen back={{ href: "/room", label: "Family" }}>
      <WishesScreen />
    </Screen>
  );
}
