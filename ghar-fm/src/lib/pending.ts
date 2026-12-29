/** The recording on its way from the recorder to the next screen. It is only ever held in memory. */
import { Asset } from "expo-asset";
import type { Guest } from "./guest";
import { readRecording } from "./clip";
import { CLIPS } from "./clips";
import { SAMPLE, type FaceId, type Voice } from "./family";
import type { As, Recording } from "./store";
/** `from` is set for the sample note of the demo, which is not from the person who holds the phone. */
export const pending: { now: (Recording & { from?: As["me"] }) | null } = { now: null };
/** What Dadi says so that nobody worries. Prism does. */
export const DADI_FELL: Voice = { text: "", secs: CLIPS["dadi-fell"].secs, src: { asset: CLIPS["dadi-fell"].src }, type: "audio/mpeg" };
export async function sampleNote(): Promise<NonNullable<typeof pending.now>> {
  const asset = Asset.fromModule(CLIPS["dadi-fell"].src);
  await asset.downloadAsync();
  const { bytes } = await readRecording(asset.localUri ?? asset.uri, true);
  return { bytes, type: "audio/mpeg", secs: DADI_FELL.secs, from: { id: "sample-dadi", name: SAMPLE.dadi.name, face: "dadi" satisfies FaceId, gender: "female", lang: "hi-IN" } };
}
/** A family code typed on one page and used on the next. */
export const invited = { code: "" };
/** The person whose link is being tried out on this phone. */
export const trying: { now: Guest | null } = { now: null };
