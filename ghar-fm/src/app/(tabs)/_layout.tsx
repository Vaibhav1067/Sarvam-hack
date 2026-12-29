import { TabList, Tabs, TabSlot, TabTrigger } from "expo-router/ui";
import { Redirect } from "expo-router";
import { View } from "react-native";
import { useStore } from "../../lib/store";
import { Bar } from "../../ui/bar";
import { LOOK } from "../../ui/glass";
import { Ground } from "../../ui/kit";
import { useScreen } from "../../ui/theme";
import { SystemBar } from "../../ui/systembar";

export default function TabsLayout() {
  const joined = useStore((s) => s.me.joined), { wide } = useScreen();
  if (!joined) return <Redirect href="/" />;
  if (LOOK === "native") return <SystemBar />;
  return (
    <View style={{ flex: 1 }}>
      <Ground />
      <Tabs style={{ flex: 1 }}>
        <TabSlot style={{ flex: 1, backgroundColor: "transparent" }} />
        {/* The list only says which tabs there are. The floating bar below is what people press. */}
        <TabList style={{ display: "none" }}>
          <TabTrigger name="home" href="/home" />
          <TabTrigger name="shows" href="/shows" />
          <TabTrigger name="note" href="/note" />
          <TabTrigger name="question" href="/question" />
          <TabTrigger name="family" href="/family" />
        </TabList>
      </Tabs>
      {wide ? null : <Bar />}
    </View>
  );
}
