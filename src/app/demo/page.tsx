import type { Metadata } from "next";
import { DemoScreen } from "@/components/DemoScreen";
import { Screen } from "@/components/Screen";
import { agentSettings } from "@/lib/phone/config";

export const metadata: Metadata = {
  title: "Demo episode",
  description: "Hear one invented family's voice notes as a radio show, in your language.",
};

export default function DemoPage() {
  return (
    <Screen surface="teak" back={{ href: "/", label: "Home" }}>
      <DemoScreen hasCall={agentSettings() !== null} />
    </Screen>
  );
}
