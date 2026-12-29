/** An address that does not exist. It says so in our own words, and shows the way home. */
import { router } from "expo-router";
import { View } from "react-native";
import { Runner } from "../tour/runner";
import { Btn, Page, T } from "../ui/kit";
import { C, useScreen } from "../ui/theme";

export default function Lost() {
  const { h } = useScreen();
  return (
    <Page>
      <View style={{ minHeight: h * 0.8, alignItems: "center", justifyContent: "center" }}>
        <Runner size={110} />
        <T s={26} w={700} accessibilityRole="header" style={{ marginTop: 26, textAlign: "center" }}>This page isn't on the tape</T>
        <T s={17} c={C.grey} style={{ marginTop: 8, textAlign: "center" }}>The link may be old or cut short.</T>
        <Btn icon="home" label="Back to home" onPress={() => router.replace("/")} style={{ marginTop: 22, alignSelf: "stretch", maxWidth: 360, width: "100%", marginHorizontal: "auto" }} />
      </View>
    </Page>
  );
}
