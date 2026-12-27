import { View } from "react-native";
import type { TextInputProps } from "react-native";
import type { useSay } from "../lib/say";
import { Dots, Field, Round } from "./kit";
import { C } from "./theme";

/** A line to type in, with a mic beside it for everybody who would rather say it. */
export function SayField({ say, ...rest }: TextInputProps & { say: ReturnType<typeof useSay> }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Field {...rest} editable={!say.on && !say.busy} placeholder={say.on ? "Listening. Press stop when you are done" : say.busy ? "Writing it down" : rest.placeholder} style={[{ flex: 1, minWidth: 0, height: 50, fontSize: 16.5 }, rest.style]} />
      <View style={{ width: 50, height: 50, alignItems: "center", justifyContent: "center" }}>
        {say.busy ? <Dots /> : <Round icon={say.on ? "stop" : "mic"} label={say.on ? "Stop" : "Say it instead"} size={50} tint={say.on ? C.red : undefined} onPress={say.press} />}
      </View>
    </View>
  );
}
