/** The camera and the screen for a video wish. Phones use their own camera app. */
import { File } from "expo-file-system";
import * as ImagePicker from "expo-image-picker";
import { Linking } from "react-native";
import { Btn } from "./kit";

export const LONGEST_WISH = 15;
export type FilmProps = { onFilm: (base64: string) => void; onProblem: (message: string) => void };

export function Filmer({ onFilm, onProblem }: FilmProps) {
  const film = async () => {
    try {
      if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) throw new Error("Ghar FM can't use the camera. Allow it in your settings, then try again.");
      const { assets } = await ImagePicker.launchCameraAsync({
        mediaTypes: ["videos"], videoMaxDuration: LONGEST_WISH, cameraType: ImagePicker.CameraType.front,
        videoExportPreset: ImagePicker.VideoExportPreset.LowQuality, videoQuality: ImagePicker.UIImagePickerControllerQualityType.Low,
      });
      if (!assets?.[0]) return;
      const file = new File(assets[0].uri);
      if ((file.size ?? 0) > 3_000_000) throw new Error("That video is too big to send. Try a shorter one, or open Ghar FM in your browser.");
      onFilm(await file.base64());
    } catch (error) { onProblem(error instanceof Error ? error.message : "The camera did not work. Please try again."); }
  };
  return <Btn icon="video" label="Record your wish" onPress={() => void film()} />;
}
export type ScreenProps = { uri: string; play?: boolean; onEnd?: () => void };
export const Screen = ({ uri }: ScreenProps) => <Btn icon="play" label="Watch it" onPress={() => void Linking.openURL(uri)} />;
