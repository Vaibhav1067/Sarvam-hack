import type { Metadata } from "next";
import { RoomScreen } from "@/components/room/RoomScreen";
import { Screen } from "@/components/Screen";

export const metadata: Metadata = { title: "Family room" };

export default function RoomPage() {
  return (
    <Screen back={{ href: "/", label: "Home" }} wide>
      <RoomScreen />
    </Screen>
  );
}
