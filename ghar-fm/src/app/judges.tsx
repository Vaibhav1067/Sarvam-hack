/** The link for judges: it opens the sample family and starts the big tour. */
import { router, useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { get, startDemo, useStore } from "../lib/store";
import { setPath, startTour, tour } from "../tour/tour";
import { Btn, Dots, Page, T } from "../ui/kit";
import { C } from "../ui/theme";

export default function Judges() {
  const own = useStore((s) => s.me.joined && !s.me.demo);
  // Home takes this page's place, so that going back never ends up on a page with nothing on it.
  useFocusEffect(useCallback(() => {
    const { me } = get();
    if (me.joined && !me.demo) return;
    if (!me.joined) startDemo();
    router.replace("/home");
    setPath("/home");
    if (!tour().on) startTour("judges");
  }, []));
  // Whoever has a family here keeps it. The sample family would take its place on this device.
  if (own) return (
    <Page foot={<Btn label="Go to my family" onPress={() => router.replace("/home")} />}>
      <T s={28} w={700} style={{ marginTop: 40 }}>This tour needs a sample family</T>
      <T s={17} c={C.grey} style={{ marginTop: 10, lineHeight: 25 }}>You are signed in to your own. Open this link in a private window, and your family stays as it is.</T>
    </Page>
  );
  return <Page><Dots /></Page>;
}
