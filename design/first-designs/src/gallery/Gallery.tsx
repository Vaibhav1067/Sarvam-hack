/** The web page that shows all five designs side by side. Every phone in it is a live mockup. */
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ScrollView, Text, View, useWindowDimensions, type TextProps } from "react-native";
import { DESIGNS, type Design } from "../designs";
import { Tap, type Screen } from "../ui/kit";
import { Loaded } from "./Loaded";
import { Stage } from "./Stage";

const INK = "#17171A";
const SCREENS: { id: Screen; name: string }[] = [
  { id: "home", name: "Home" },
  { id: "record", name: "Record" },
  { id: "listen", name: "Listen" },
  { id: "call", name: "Call" },
];
type Phone = "iphone" | "android";
const PHONES = {
  iphone: { name: "iPhone", width: 390, height: 844, top: 54, bottom: 26, radius: 54, rim: 11 },
  android: { name: "Android", width: 412, height: 892, top: 40, bottom: 20, radius: 34, rim: 9 },
};
const DESK = { width: 1200, height: 740 };

type Props = TextProps & { size?: number; head?: boolean; strong?: boolean; color?: string };
function Say({ size = 18, head, strong, color = INK, style, ...rest }: Props) {
  const fontFamily = head ? "AnekLatin_800ExtraBold" : strong ? "Mukta_600SemiBold" : "Mukta_400Regular";
  return <Text {...rest} style={[{ fontFamily, fontSize: size, lineHeight: Math.round(size * (head ? 1.12 : 1.5)), color }, style]} />;
}

const fromHash = () => DESIGNS.find((d) => `#${d.id}` === window.location.hash) ?? null;

export function Gallery() {
  const { width } = useWindowDimensions();
  const [phone, setPhone] = useState<Phone>("iphone");
  const [open, setOpen] = useState<Design | null>(fromHash);
  const page = useRef<ComponentRef<typeof ScrollView>>(null);
  const tops = useRef<Partial<Record<string, number>>>({});

  useEffect(() => {
    const read = () => setOpen(fromHash());
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const gutter = width < 700 ? 18 : Math.max(32, (width - 1280) / 2);
  return (
    <Loaded fonts="gallery" ground="#FFFFFF">
      {open ? (
        <Stage key={open.id} design={open} close={() => (window.location.hash = "")} />
      ) : (
        <ScrollView ref={page} style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
          <View role="banner" style={{ paddingHorizontal: gutter, paddingTop: width < 700 ? 28 : 48, paddingBottom: 32 }}>
            <Say head role="heading" aria-level={1} size={width < 700 ? 40 : 60}>
              Ghar FM, five ways
            </Say>
            <Say size={19} style={{ maxWidth: 680, marginTop: 10 }}>
              Every phone below is a live mockup, opened on a different screen, so tap anything. The family is invented. There is no
              sound, microphone or calling yet.
            </Say>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 22, alignItems: "center" }}>
              {DESIGNS.map((d) => (
                <Tap
                  key={d.id}
                  label={`Go to ${d.name}`}
                  onPress={() => page.current?.scrollTo({ y: tops.current[d.id] ?? 0, animated: true })}
                  style={{ backgroundColor: d.field, borderRadius: 24, minHeight: 48, justifyContent: "center", paddingHorizontal: 20 }}
                >
                  <Say strong color={d.ink}>
                    {d.name}
                  </Say>
                </Tap>
              ))}
            </View>
            <View role="radiogroup" aria-label="Show the phones as" style={{ flexDirection: "row", gap: 6, marginTop: 20, alignItems: "center" }}>
              <Say style={{ marginRight: 8 }}>Show the phones as</Say>
              {(Object.keys(PHONES) as Phone[]).map((id) => (
                <Tap
                  key={id}
                  label={PHONES[id].name}
                  role="radio"
                  aria-checked={phone === id}
                  onPress={() => setPhone(id)}
                  style={{ borderRadius: 10, borderWidth: 2, borderColor: INK, backgroundColor: phone === id ? INK : "#FFFFFF", paddingHorizontal: 16, justifyContent: "center" }}
                >
                  <Say strong color={phone === id ? "#FFFFFF" : INK}>
                    {PHONES[id].name}
                  </Say>
                </Tap>
              ))}
            </View>
          </View>
          {DESIGNS.map((design) => (
            <View key={design.id} onLayout={(e) => (tops.current[design.id] = e.nativeEvent.layout.y)}>
              <Section design={design} phone={phone} page={width} gutter={gutter} />
            </View>
          ))}
        </ScrollView>
      )}
    </Loaded>
  );
}

function Section({ design, phone, page, gutter }: { design: Design; phone: Phone; page: number; gutter: number }) {
  const { ink, field } = design;
  const body = PHONES[phone];
  const gap = page < 700 ? 20 : 28;
  const content = page - gutter * 2;
  // Four across when they fit. Otherwise the row moves sideways and shows part of the next one.
  const each = content >= 1080 ? (content - gap * 3) / 4 : page < 480 ? content * 0.84 : 300;
  const scale = each / (body.width + body.rim * 2);
  const desk = content / DESK.width;
  const facts = [["Suits", design.suits], ["Taken from", design.from], ["Keep in mind", design.mind]] as const;

  return (
    <View role="region" aria-label={design.name} style={{ backgroundColor: field, paddingTop: page < 700 ? 40 : 64, paddingBottom: page < 700 ? 44 : 72 }}>
      <View style={{ paddingHorizontal: gutter, flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: 18 }}>
        <View style={{ flexShrink: 1, maxWidth: 700 }}>
          <Say head role="heading" aria-level={2} size={page < 700 ? 40 : 56} color={ink}>
            {design.name}
          </Say>
          <Say size={page < 700 ? 19 : 21} color={ink} style={{ marginTop: 6 }}>
            {design.idea}
          </Say>
        </View>
        <Tap
          label={`Open ${design.name} full screen`}
          onPress={() => (window.location.hash = design.id)}
          style={{ borderRadius: 26, minHeight: 52, justifyContent: "center", paddingHorizontal: 24, backgroundColor: ink }}
        >
          <Say strong color={field}>
            Open full screen
          </Say>
        </Tap>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={content < 1080} style={{ marginTop: 32 }} contentContainerStyle={{ paddingHorizontal: gutter, gap, paddingBottom: 12 }}>
        {SCREENS.map((screen) => (
          <View key={screen.id} role="group" aria-label={`${design.name}, ${screen.name} screen`}>
            <Body {...{ design, body, scale, phone }} start={screen.id} />
            <Say strong color={ink} style={{ textAlign: "center", marginTop: 12 }}>
              {screen.name}
            </Say>
          </View>
        ))}
      </ScrollView>

      {page >= 600 ? (
        <View style={{ paddingHorizontal: gutter, marginTop: 36 }} role="group" aria-label={`${design.name} on the web`}>
          <View style={{ borderRadius: 16, overflow: "hidden", borderWidth: 6, borderColor: INK, backgroundColor: INK, width: content, height: DESK.height * desk }}>
            <View style={{ width: DESK.width, height: DESK.height, transformOrigin: "top left", transform: [{ scale: (content - 12) / DESK.width }] }}>
              <Loaded fonts={design.id} ground={design.ground}>
                <design.App start={["transistor", "overlap"].includes(design.id) ? "listen" : "home"} width={DESK.width} height={DESK.height} top={0} bottom={0} scale={desk} />
              </Loaded>
            </View>
          </View>
          <Say strong color={ink} style={{ textAlign: "center", marginTop: 12 }}>
            On the web
          </Say>
        </View>
      ) : null}

      <View style={{ paddingHorizontal: gutter, marginTop: 32, flexDirection: page < 700 ? "column" : "row", gap: page < 700 ? 16 : 36 }}>
        {facts.map(([title, text]) => (
          <View key={title} style={{ flex: page < 700 ? undefined : 1 }}>
            <Say strong color={ink} role="heading" aria-level={3} size={19}>
              {title}
            </Say>
            <Say color={ink} size={17}>
              {text}
            </Say>
          </View>
        ))}
      </View>
    </View>
  );
}

type BodyProps = { design: Design; body: (typeof PHONES)[Phone]; phone: Phone; scale: number; start: Screen };
function Body({ design, body, phone, scale, start }: BodyProps) {
  const width = body.width + body.rim * 2;
  const height = body.height + body.rim * 2;
  return (
    <View style={{ width: width * scale, height: height * scale }}>
      <View style={{ width, height, transformOrigin: "top left", transform: [{ scale }], backgroundColor: INK, borderRadius: body.radius + body.rim, padding: body.rim }}>
        <View style={{ width: body.width, height: body.height, borderRadius: body.radius, overflow: "hidden", backgroundColor: design.ground }}>
          <Loaded fonts={design.id} ground={design.ground}>
            <design.App key={phone} start={start} width={body.width} height={body.height} top={body.top} bottom={body.bottom} scale={scale} held={start === "record"} />
          </Loaded>
        </View>
        <View
          aria-hidden
          pointerEvents="none"
          style={
            phone === "iphone"
              ? { position: "absolute", top: body.rim + 11, left: width / 2 - 56, width: 112, height: 32, borderRadius: 16, backgroundColor: "#000000" }
              : { position: "absolute", top: body.rim + 12, left: width / 2 - 10, width: 20, height: 20, borderRadius: 10, backgroundColor: "#000000" }
          }
        />
      </View>
    </View>
  );
}
