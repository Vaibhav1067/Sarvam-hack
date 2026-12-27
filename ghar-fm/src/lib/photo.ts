/** A photo from the camera or the album, turned upright and made small enough to send. */
import { Asset } from "expo-asset";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

const LONGEST_SIDE = 1600;
export type Photo = { uri: string; base64: string };

async function small(uri: string, width: number, height: number): Promise<Photo> {
  const work = ImageManipulator.manipulate(uri);
  if (Math.max(width, height) > LONGEST_SIDE) work.resize(width > height ? { width: LONGEST_SIDE } : { height: LONGEST_SIDE });
  const done = await (await work.renderAsync()).saveAsync({ base64: true, compress: 0.75, format: SaveFormat.JPEG });
  if (!done.base64) throw new Error("We could not open that photo. Try another one.");
  return { uri: done.uri, base64: done.base64.replace(/^data:[^,]*,/, "") };
}

/** Null when the person changed their mind. */
export async function pickPhoto(from: "camera" | "album"): Promise<Photo | null> {
  if (from === "camera" && !(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error("Ghar FM can't use the camera. Allow it in your settings, or choose a photo.");
  const { assets } = await (from === "camera" ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ["images"] });
  const one = assets?.[0];
  return one ? small(one.uri, one.width, one.height) : null;
}

/** An invented letter, to try it with. */
export async function samplePhoto(): Promise<Photo> {
  const asset = Asset.fromModule(require("../../assets/sample/letter.jpg") as number);
  await asset.downloadAsync();
  return small(asset.localUri ?? asset.uri, asset.width ?? 900, asset.height ?? 1160);
}
