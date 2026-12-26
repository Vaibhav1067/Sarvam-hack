import type { ComponentType } from "react";
import type { FONTS } from "../ui/fonts";
import type { DesignProps } from "../ui/kit";
import { Booth } from "./Booth";
import { Cassette } from "./Cassette";
import { Khidki } from "./Khidki";
import { Overlap } from "./Overlap";
import { Transistor } from "./Transistor";

export type DesignId = Exclude<keyof typeof FONTS, "gallery">;
export type Design = {
  id: DesignId;
  name: string;
  idea: string;
  suits: string;
  from: string;
  mind: string;
  /** The field behind it in the gallery, and the text on that field. */
  field: string;
  ink: string;
  /** Shown while its fonts load. */
  ground: string;
  App: ComponentType<DesignProps>;
};

export const DESIGNS: Design[] = [
  {
    id: "transistor", name: "Transistor", App: Transistor,
    idea: "The app is a radio, and every relative is a station. Turn the dial to choose whom to hear.",
    suits: "Parents and grandparents who grew up with a set like this in the kitchen.",
    from: "Refero: the full-screen radio in ROVR and the tower in ElevenMusic.",
    mind: "Past about eight relatives, a dial is slower than a list.",
    field: "#FFE39A", ink: "#3B0D08", ground: "#C62B22",
  },
  {
    id: "booth", name: "Booth", App: Booth,
    idea: "Painted like a yellow phone booth. Three huge words fill the screen, in English or in Hindi.",
    suits: "Dadi, weak eyesight, bright sun and first smartphones.",
    from: "Refero: the giant On-the-Go call buttons in Gmail, and ROVR's full-width blocks.",
    mind: "Younger relatives may find it blunt. It could also be an easy mode inside another design.",
    field: "#143FA6", ink: "#FFFFFF", ground: "#FFD21F",
  },
  {
    id: "cassette", name: "Cassette", App: Cassette,
    idea: "Every week is a tape. Side A is their real voices, side B is your language. Turn it over any time.",
    suits: "Families who want to keep every show, like a shelf of old tapes.",
    from: "Refero: the record sleeve in [untitled] and the recorder in Stemz. Figma: the covers in Podcast UI Design.",
    mind: "The player must learn to play one side at a time. Today it plays the voice, then the translation.",
    field: "#5FE0B0", ink: "#14121F", ground: "#FFFFFF",
  },
  {
    id: "khidki", name: "Khidki", App: Khidki,
    idea: "Khidki means window. The family lives in one building, and shut shutters show who has not spoken.",
    suits: "All ages. You see who is missing before you read a word.",
    from: "Refero: the drawn houses in Lake. Figma: the illustrated Weather App UI Design.",
    mind: "It needs more drawn faces, and a step where each person picks theirs.",
    field: "#A6E3E9", ink: "#0E2B2A", ground: "#FA9DB0",
  },
  {
    id: "overlap", name: "Overlap", App: Overlap,
    idea: "The circles you already have, taken further. Whoever has spoken touches your show in the middle.",
    suits: "Keeping the Ghar FM look your team already made.",
    from: "Your current app, plus Podimo's word by word transcript and Telegram's round recorder on Refero.",
    mind: "Past six relatives, the circles on the home screen need a second arrangement.",
    field: "#3B0A45", ink: "#FFFFFF", ground: "#FFFFFF",
  },
];
