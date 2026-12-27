/** A talk with the host. It needs the sound of a browser, so in Expo Go there is only the recorder. */
import type { SharedValue } from "react-native-reanimated";
import type { Pass } from "./ask";
import type { Lang } from "./languages";
import type { Take } from "./recorder";
import type { Who } from "./turns";

export type Line = { who: Who; text: string };
export type Talk = {
  state: "idle" | "ringing" | "live" | "packing" | "done";
  /** Whose turn it is. */
  who: Who;
  /** How loud that one is, from 0 to 1. */
  level: SharedValue<number>;
  lines: Line[];
  /** What the person told, in their own voice. Null when there was no story in it. */
  take: Take | null;
  problem: string | null;
  start: (with_: { name: string; lang: Lang; question: string; family: Pass }) => Promise<void>;
  stop: () => void;
};
export const canTalk: boolean = false;
export function useTalk(): Talk {
  throw new Error("The host only talks in a browser.");
}
