/** The sample video wish of the demo. Drawn, spoken by Bulbul, and dubbed once by Sarvam Content Studio. */
import { Asset } from "expo-asset";

const FILMS = { en: require("../../assets/sample/wish-en.mp4") as number, hi: require("../../assets/sample/wish-hi.mp4") as number };
export const sampleWish = (which: keyof typeof FILMS) => Asset.fromModule(FILMS[which]).uri;
