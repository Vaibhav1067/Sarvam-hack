/** One design, filling the screen it is on: a phone, a tablet or a browser window. */
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Design } from "../designs";
import { Icon, Tap, WIDE } from "../ui/kit";
import { Loaded } from "./Loaded";

const BAR = 48;

export function Stage({ design, close }: { design: Design; close: () => void }) {
  const window = useWindowDimensions();
  const inset = useSafeAreaInsets();
  const wide = window.width >= WIDE;
  // Between a phone and a computer, the phone layout stands in the middle.
  const width = wide ? window.width : Math.min(window.width, 500);
  const room = window.height - inset.top - BAR;
  const height = Math.max(room, wide ? 660 : 700);
  return (
    <View style={{ flex: 1, backgroundColor: "#17171A", paddingTop: inset.top }}>
      <View style={{ height: BAR, flexDirection: "row", alignItems: "center", paddingHorizontal: 8 }}>
        <Tap label="Back to all five designs" onPress={close} style={{ flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 8 }}>
          <Icon name="back" size={20} color="#FFFFFF" />
          <Text style={{ color: "#FFFFFF", fontFamily: "AnekLatin_600SemiBold", fontSize: 17 }}>All five designs</Text>
        </Tap>
      </View>
      <ScrollView scrollEnabled={height > room} bounces={false} contentContainerStyle={{ alignItems: "center" }}>
        <View style={{ width, height }}>
          <Loaded fonts={design.id} ground={design.ground}>
            <design.App start="home" width={width} height={height} top={wide ? 0 : 8} bottom={inset.bottom} scale={1} />
          </Loaded>
        </View>
      </ScrollView>
    </View>
  );
}
