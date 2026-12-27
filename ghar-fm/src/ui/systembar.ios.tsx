/**
 * The tab bar that iOS 26 draws itself, out of real liquid glass. It bends what slides under it, the drop follows your finger
 * from tab to tab, and it shrinks while you read down a page.
 */
import { router } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { feel } from "../lib/feel";
import { C, FONT, GROUND } from "./theme";
import { tr, useWords } from "../lib/words";

const { Icon, Label } = NativeTabs.Trigger;
const ground = `linear-gradient(180deg, ${GROUND.colors.map((color, i) => `${color} ${GROUND.locations[i]! * 100}%`).join(", ")})`;
/** The ground is part of the tab itself, so that a change of tab never flashes. The pages leave room for the bar by themselves. */
const page = { contentStyle: { backgroundColor: GROUND.colors[0], experimental_backgroundImage: ground }, disableAutomaticContentInsets: true };

export function SystemBar() {
  useWords();
  return (
    <NativeTabs tintColor={C.deep} labelStyle={{ fontFamily: FONT[600], fontSize: 10.5 }} minimizeBehavior="onScrollDown" screenListeners={{ tabPress: () => feel.tap() }}>
      <NativeTabs.Trigger name="home" {...page}><Icon sf={{ default: "house", selected: "house.fill" }} /><Label>{tr("Home")}</Label></NativeTabs.Trigger>
      <NativeTabs.Trigger name="shows" {...page}><Icon sf="recordingtape" /><Label>{tr("Shows")}</Label></NativeTabs.Trigger>
      {/* Not a place but a button: it can't be selected, and a press opens the recorder. */}
      <NativeTabs.Trigger name="note" {...page} disabled accessibilityLabel={tr("Record a voice note")} listeners={{ tabPress: () => router.push("/record") }}>
        <Icon src={require("../../assets/record.png")} renderingMode="original" /><Label>{tr("Record")}</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="question" {...page}><Icon sf={{ default: "questionmark.bubble", selected: "questionmark.bubble.fill" }} /><Label>{tr("Question")}</Label></NativeTabs.Trigger>
      <NativeTabs.Trigger name="family" {...page}><Icon sf={{ default: "person.2", selected: "person.2.fill" }} /><Label>{tr("Family")}</Label></NativeTabs.Trigger>
    </NativeTabs>
  );
}
