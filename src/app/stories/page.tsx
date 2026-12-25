import type { Metadata } from "next";
import { Screen } from "@/components/Screen";
import { StoriesScreen } from "@/components/StoriesScreen";

export const metadata: Metadata = { title: "Family stories" };

export default function StoriesPage() {
  return (
    <Screen back={{ href: "/room", label: "Family" }}>
      <StoriesScreen />
    </Screen>
  );
}
