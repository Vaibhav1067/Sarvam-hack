/** What you see on a real phone: five doors. */
import { useEffect, useState } from "react";
import { BackHandler, ScrollView, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DESIGNS, type Design } from "../designs";
import { Tap } from "../ui/kit";
import { Loaded } from "./Loaded";
import { Stage } from "./Stage";

export function Picker() {
  const [open, setOpen] = useState<Design | null>(null);
  const inset = useSafeAreaInsets();
  useEffect(() => {
    if (!open) return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => {
      setOpen(null);
      return true;
    });
    return () => back.remove();
  }, [open]);

  return (
    <Loaded fonts="gallery" ground="#FFFFFF">
      {open ? (
        <Stage key={open.id} design={open} close={() => setOpen(null)} />
      ) : (
        <ScrollView style={{ backgroundColor: "#FFFFFF" }} contentContainerStyle={{ padding: 16, gap: 12, paddingTop: inset.top + 16, paddingBottom: inset.bottom + 16 }}>
          <Text role="heading" style={{ fontFamily: "AnekLatin_800ExtraBold", fontSize: 34, color: "#17171A" }}>
            Ghar FM, five ways
          </Text>
          {DESIGNS.map((design) => (
            <Tap key={design.id} label={`Open ${design.name}`} onPress={() => setOpen(design)} style={{ backgroundColor: design.field, borderRadius: 20, padding: 20 }}>
              <Text style={{ fontFamily: "AnekLatin_800ExtraBold", fontSize: 28, color: design.ink }}>{design.name}</Text>
              <Text style={{ fontFamily: "Mukta_400Regular", fontSize: 17, lineHeight: 24, color: design.ink }}>{design.idea}</Text>
            </Tap>
          ))}
        </ScrollView>
      )}
    </Loaded>
  );
}
