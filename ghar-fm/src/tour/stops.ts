/** The two tours: what Runner shows, where, and what it says. */
import type { Href } from "expo-router";
import type { IconName } from "../ui/icons";
import { trying } from "../lib/pending";
import { guestFor, newestShow } from "../lib/store";
import { callHref } from "../ui/askcard";

/** Every product of Sarvam that is at work in the app, and what it does there. `path` is the request that uses it. */
export const PRODUCTS = {
  saaras: { name: "Saaras", does: "Writes down what they said" },
  mayura: { name: "Mayura", does: "Puts it in 11 languages" },
  prism: { name: "Prism", does: "Notices when somebody needs help" },
  sarvam: { name: "Sarvam 105B", does: "Writes the host's script" },
  bulbul: { name: "Bulbul", does: "Gives the host a voice" },
  cowork: { name: "Cowork", does: "Finds time for the call" },
  token: { name: "Token Factory", does: "Finds a moment by its meaning" },
  dictate: { name: "Dictate", does: "Types for whoever can't" },
  document: { name: "Document AI", does: "Reads old letters" },
  studio: { name: "Content Studio", does: "Dubs a video wish" },
  agents: { name: "Voice Agents", does: "Talks with the shy ones" },
} as const;
export type Product = keyof typeof PRODUCTS;
/** Which products answered when a request came back. */
export const ANSWERED: Record<string, Product[]> = {
  hear: ["saaras", "mayura", "prism"], host: ["sarvam"], speak: ["mayura", "bulbul"], "cowork-try": ["cowork"], find: ["token"], dictate: ["dictate"], letter: ["document"],
};

export type Kind = "judges" | "quick";
export type Stop = {
  id: string;
  part: string;
  /** Null: it stands in the middle of the page. */
  spot: string | null;
  path: string;
  /** How to get there, when it is more than opening the page. */
  go?: () => Href | Promise<Href>;
  title: string;
  say: string;
  uses?: Product[];
  /** What Runner does when the big button is pressed. `on` goes to the next stop at once. */
  act?: { id: string; label: string; icon?: IconName; wait?: string; on?: boolean; /** Not needed when the page already did it. */ soft?: boolean; /** It starts by itself: while Runner speaks, or after that when it makes a sound of its own. */ auto?: "now" | "after" };
  /** What it points at once that is done, when that is something else. */
  after?: string;
  /** The last one, with all the products and what to do next. */
  end?: boolean;
};

const callDadi = (): Href => ({ pathname: "/call", params: { name: "Dadi", face: "dadi", reason: "Their note sounded serious", question: "Is everything all right now?" } });
const newest = (): Href => ({ pathname: "/listen", params: { show: newestShow().id } });

/** Under two minutes. One sentence for each stop, and the page does its part while Runner speaks. */
const JUDGES: Stop[] = [
  { id: "hello", part: "Hello", path: "/home", spot: null, title: "Hi, I'm Runner!", say: "Ghar FM turns your family's voice notes into a weekly radio show that gets you calling home." },
  { id: "flip", part: "Listen", path: "/listen", spot: "deck", go: newest, title: "One tape, 11 languages", say: "Side A is how they said it, and side B is the same show in your language.", uses: ["mayura", "bulbul"], act: { id: "flip", label: "Flip it", icon: "flip", wait: "Watch the player" } },
  { id: "record", part: "Speak", path: "/record", spot: "recorder", title: "Dadi sends a note", say: "Listen to what she says, and what she hides.", act: { id: "sample", label: "Play Dadi's note", icon: "play", wait: "Dadi is speaking", on: true, auto: "now" } },
  { id: "heard", part: "Speak", path: "/sent", spot: "heard", after: "steps", go: () => ({ pathname: "/sent", params: { sample: "1" } }), title: "Prism hears what she hides", say: "She fell but says not to worry, so the new show is gentle about it.", uses: ["saaras", "prism", "sarvam", "bulbul"], act: { id: "make", label: "Make the show", icon: "shows", wait: "Sarvam 105B is writing, then Bulbul speaks", auto: "after" } },
  { id: "call", part: "Call", path: "/call", spot: "coach", go: callDadi, title: "A reason, and the first line", say: "Every show ends with who to call, and teaches you what to say in their language.", uses: ["mayura", "bulbul"], act: { id: "coach", label: "Teach me the line", icon: "speaker", wait: "Asking Mayura and Bulbul", auto: "after" } },
  { id: "cowork", part: "Call", path: "/cowork", spot: "cowork", go: () => ({ pathname: "/cowork", params: { name: "Dadi", question: "Is everything all right now?", lang: "hi-IN" } }), title: "No time? Cowork finds some", say: "Our connector lets Sarvam Cowork plan the call around your calendar.", uses: ["cowork"], act: { id: "cowork", label: "Ask it live", wait: "Asking the same tool Cowork uses", auto: "now" } },
  { id: "find", part: "Remember", path: "/shows", spot: "find", title: "Find any moment", say: "Ask in any language, and Token Factory finds it by its meaning.", uses: ["token", "dictate"], act: { id: "find", label: "Ask it in Hindi", icon: "search", wait: "Searching by meaning", auto: "now" } },
  { id: "letter", part: "Remember", path: "/letter", spot: "letter", title: "Old letters, read out loud", say: "Document AI reads the handwriting, so the whole family can hear it.", uses: ["document", "mayura", "bulbul"], act: { id: "letter", label: "Read a sample letter", icon: "photo", wait: "Document AI is reading the handwriting", auto: "now" } },
  { id: "wish", part: "Reach everyone", path: "/wish", spot: "wish", title: "Your face, their language", say: "Meera said this in English, and Content Studio lets Dadi hear it in Hindi.", uses: ["studio"], act: { id: "wish", label: "Play it", icon: "play", soft: true, auto: "after" } },
  { id: "talk", part: "Reach everyone", path: "/talk", spot: "talk", title: "For whoever freezes at a mic", say: "The host rings them and asks, and only their own words go on the tape.", uses: ["agents"] },
  { id: "bolo", part: "Reach everyone", path: "/bolo", spot: "bolo", go: async () => { trying.now = await guestFor({ name: "Dadi", lang: "hi-IN", gender: "female" }); return "/bolo" as const; }, title: "Dadi needs no app", say: "She opens a link, presses one big button and speaks.", uses: ["saaras", "bulbul"] },
  { id: "privacy", part: "Trust", path: "/privacy", spot: "lock", title: "We can't listen to it either", say: "Each recording is locked on the phone, and only the family has the key.", act: { id: "lock", label: "Show both sides", icon: "lock", auto: "now" } },
  { id: "end", part: "Trust", path: "/home", spot: null, title: "That was all 11, in one app", say: "And all of it for one thing: more calls home.", end: true },
];

const QUICK: Stop[] = [
  { id: "q-hello", part: "Hello", path: "/home", spot: null, title: "Hi, I'm Runner!", say: "Everyone sends a short voice note, and once a week it becomes your family's own show." },
  { id: "q-tape", part: "Listen", path: "/home", spot: "tape", title: "This is your show", say: "Your family's newest notes are on this tape.", act: { id: "play", label: "Put it in the player", icon: "play", on: true } },
  { id: "q-flip", part: "Listen", path: "/listen", spot: "deck", go: newest, title: "It has two sides", say: "Side A is their real voices, and side B is the same words in your language.", act: { id: "flip", label: "Flip it", icon: "flip", wait: "Watch the player" } },
  { id: "q-record", part: "Speak", path: "/record", spot: "recorder", title: "Your turn, 30 seconds", say: "Press the red key and talk as you would at home." },
  { id: "q-call", part: "Call", path: "/call", spot: "coach", go: () => callHref(newestShow()), title: "Then call them", say: "Every show tells you who to call and what to say first." },
  { id: "q-family", part: "Family", path: "/family", spot: "invite", title: "Bring your family", say: "One link brings everybody in." },
  { id: "q-end", part: "Family", path: "/home", spot: null, title: "That's it!", say: "Send a note, hear the show, call home.", end: true },
];
export const TOURS: Record<Kind, Stop[]> = { judges: JUDGES, quick: QUICK };
