/** The two tours: what Runner shows, where, and what it says. */
import type { Href } from "expo-router";
import type { IconName } from "../ui/icons";
import { trying } from "../lib/pending";
import { get, guestFor, needsCall, newestShow } from "../lib/store";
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
  act?: { id: string; label: string; icon?: IconName; wait?: string; on?: boolean; /** Not needed when the page already did it. */ soft?: boolean };
  /** What it says once that is done. */
  then?: string;
  /** What it points at once that is done, when that is something else. */
  after?: string;
  when?: () => boolean;
  /** The last one, with all the products and what to do next. */
  end?: boolean;
};

const worried = () => { const { notes, me } = get(); return needsCall(notes, me.id, Date.now())[0]; };
const callDadi = (): Href => ({ pathname: "/call", params: { name: "Dadi", face: "dadi", reason: "Their note sounded serious", question: "Is everything all right now?" } });

const JUDGES: Stop[] = [
  { id: "hello", part: "Hello", path: "/home", spot: null, title: "Hi, I'm Runner!", say: "Families want to call home. They run out of time, words and reasons. Ghar FM fixes that. In about five minutes I'll show you all of it, with every Sarvam product at work. This family is a sample, and nothing you do here is stored." },
  { id: "tape", part: "Listen", path: "/home", spot: "tape", title: "One tape from the whole family", say: "Dadi speaks Hindi, Kavin speaks Tamil, Rupa Mashi speaks Bengali. Each sent a voice note of 30 seconds or less, and it became this week's show.", act: { id: "play", label: "Put it in the player", icon: "play", on: true } },
  { id: "side-a", part: "Listen", path: "/listen", spot: "words", go: () => ({ pathname: "/listen", params: { show: newestShow().id } }), title: "Side A is their real voices", say: "In your family you hear Dadi as she is, with her words in your language below. We never copy a voice. This sample family is played by Bulbul, and so is the host.", uses: ["saaras", "mayura", "bulbul"], act: { id: "resume", label: "Play it", icon: "play", soft: true } },
  { id: "flip", part: "Listen", path: "/listen", spot: "deck", go: () => ({ pathname: "/listen", params: { show: newestShow().id } }), title: "Turn the tape over", say: "A cousin in Chennai can't follow Hindi. So the tape has a side B, like tapes always did.", uses: ["mayura", "bulbul"], act: { id: "flip", label: "Flip it", icon: "flip", wait: "Watch the player" }, then: "Side B has the same words, spoken in your language. Same tape, same place, nobody left out." },
  { id: "language", part: "Listen", path: "/home", spot: "langs", after: "tape", title: "11 languages, not just subtitles", say: "The buttons, the show, the voices, even the handwriting on the tape. Try it.", uses: ["sarvam", "bulbul"], act: { id: "language", label: "Change it", icon: "flip" }, then: "Look, even the handwriting. I'll put your language back when you go on." },
  { id: "record", part: "Speak", path: "/record", spot: "recorder", title: "Now somebody sends a note", say: "Press Record and say anything, in any language. No microphone here? Then listen to a note from Dadi. Mind what she says.", uses: ["saaras"], act: { id: "sample", label: "Play Dadi's note", icon: "play", wait: "Dadi is speaking", on: true } },
  { id: "heard", part: "Speak", path: "/sent", spot: "heard", go: () => ({ pathname: "/sent", params: { sample: "1" } }), title: "Prism hears what she hides", say: "Saaras writes down her words and Mayura puts them in English. Then Prism answers one question: did something happen to her? She said not to worry. Prism worries.", uses: ["saaras", "mayura", "prism"] },
  { id: "make", part: "Speak", path: "/sent", spot: "steps", go: () => ({ pathname: "/sent", params: { sample: "1" } }), title: "A new show, made in front of you", say: "Nobody edits anything. The host reads the notes, writes a show around them, and knows when not to joke.", uses: ["sarvam", "bulbul"], act: { id: "make", label: "Make the show", icon: "shows", wait: "Sarvam 105B is writing, then Bulbul speaks" }, then: "Written and spoken just now. You can play it here, or go on with me." },
  { id: "worried", part: "Call", path: "/home", spot: "worried", when: () => !!worried(), title: "The whole family sees it", say: "In a real family this card is now on everybody's phone. No doctor and no alarm, just the one thing that helps: call Dadi today.", uses: ["prism"], act: { id: "worried", label: "Open it", icon: "call", on: true } },
  { id: "call", part: "Call", path: "/call", spot: "coach", go: callDadi, title: "A reason, and the first line", say: "Every show ends here: who to call, why, and what to ask. If your Hindi is rusty, the app teaches you the sentence.", uses: ["mayura", "bulbul"], act: { id: "coach", label: "Teach me the line", icon: "speaker", wait: "Asking Mayura and Bulbul" }, then: "In her script, in yours, and out loud. Now nothing stands between you and the green button." },
  { id: "cowork", part: "Call", path: "/cowork", spot: "cowork", go: () => ({ pathname: "/cowork", params: { name: "Dadi", question: "Is everything all right now?", lang: "hi-IN" } }), title: "No time now? Cowork finds some", say: "We built a connector for Sarvam Cowork. It gets who to call and what to say from us, and finds the free quarter of an hour in your calendar.", uses: ["cowork"], act: { id: "cowork", label: "Ask it live", wait: "Asking the same tool Cowork uses" }, then: "That is what Cowork receives. It adds the time from your own calendar." },
  { id: "find", part: "Remember", path: "/shows", spot: "find", title: "Find any moment, in any language", say: "Years of tapes, and nobody has to remember the week. Token Factory searches by meaning, not by word. The little mic beside the box is Dictate, for whoever doesn't type.", uses: ["token", "dictate"], act: { id: "find", label: "Ask it in Hindi", icon: "search", wait: "Searching by meaning" }, then: "The question was in Hindi, and the answer comes in Dadi's own voice." },
  { id: "letter", part: "Remember", path: "/letter", spot: "letter", title: "Old letters, read out loud", say: "Take a photo of an old letter. Document AI reads the handwriting, and it plays on the next show in everybody's language.", uses: ["document", "mayura", "bulbul"], act: { id: "letter", label: "Read a sample letter", icon: "photo", wait: "Document AI is reading the handwriting" }, then: "From paper to a voice the whole family understands." },
  { id: "wish", part: "Reach everyone", path: "/wish", spot: "wish", title: "Your face, their language", say: "Say happy new year in English, and Dadi sees you say it in Hindi. Content Studio really dubbed this one. Meera is drawn, so no real family is on show.", uses: ["studio"], act: { id: "wish", label: "Play both", icon: "play" }, then: "First what Meera said, then what Dadi hears." },
  { id: "talk", part: "Reach everyone", path: "/talk", spot: "talk", title: "For whoever freezes at a mic", say: "Some people never record anything. So the host rings them, asks, listens, and asks once more. Only their own words go on the tape. Press the round button if you have a microphone.", uses: ["agents"] },
  { id: "easy", part: "Reach everyone", path: "/easy", spot: "easy", title: "Dadi needs no app", say: "She gets a link on WhatsApp. No sign up and no typing. She hears a question in her language, presses one big button and speaks.", uses: ["bulbul", "saaras"], act: { id: "easy", label: "See what Dadi sees", on: true } },
  { id: "bolo", part: "Reach everyone", path: "/bolo", spot: "bolo", go: async () => { trying.now = await guestFor({ name: "Dadi", lang: "hi-IN", gender: "female" }); return "/bolo" as const; }, title: "This is all of Dadi's screen", say: "One question, one button, in big letters. That is what a family radio has to be when half the family never installs anything." },
  { id: "send", part: "Reach everyone", path: "/send", spot: "send", go: () => ({ pathname: "/send", params: { show: "sample-12" } }), title: "Or one audio for the family group", say: "The whole show in one file, in any of the 11 languages. It plays on WhatsApp like any other voice message.", uses: ["mayura", "bulbul"], act: { id: "send", label: "Hear it", icon: "play", wait: "Putting it in one file" }, then: "Real voice first, then the same words in the language you choose." },
  { id: "privacy", part: "Trust", path: "/privacy", spot: "lock", title: "We can't listen to it either", say: "Each recording is locked on the phone before it is saved. The key comes from the family's code, and we never have it.", act: { id: "lock", label: "Show both sides", icon: "lock" }, then: "The first is what the family hears. The second is all that our database holds." },
  { id: "end", part: "Trust", path: "/home", spot: null, title: "That was all 11, in one app", say: "And one number to judge it by: how often somebody calls home.", end: true },
];

const QUICK: Stop[] = [
  { id: "q-hello", part: "Hello", path: "/home", spot: null, title: "Hi, I'm Runner!", say: "Ghar FM is your family's own radio. Everyone sends a short voice note, and once a week it becomes a show. I'll show you how in one minute." },
  { id: "q-tape", part: "Listen", path: "/home", spot: "tape", title: "This is your show", say: "Your family's newest notes are on this tape. Press it to listen.", act: { id: "play", label: "Put it in the player", icon: "play", on: true } },
  { id: "q-flip", part: "Listen", path: "/listen", spot: "deck", go: () => ({ pathname: "/listen", params: { show: newestShow().id } }), title: "It has two sides", say: "Side A is their real voices. Side B is the same words in your language.", act: { id: "flip", label: "Flip it", icon: "flip", wait: "Watch the player" }, then: "Flip it whenever you like. It stays in the same place." },
  { id: "q-record", part: "Speak", path: "/record", spot: "recorder", title: "Your turn, 30 seconds", say: "Press the red key and talk as you would at home. Any language. The others hear your real voice." },
  { id: "q-call", part: "Call", path: "/call", spot: "coach", go: () => callHref(newestShow()), title: "Then call them", say: "Every show tells you who to call, why, and what to say first. It even teaches you the sentence in their language." },
  { id: "q-family", part: "Family", path: "/family", spot: "invite", title: "Bring your family", say: "One link brings them in. Turn on “Free to talk” when you have time, and they know it's a good moment." },
  { id: "q-end", part: "Family", path: "/home", spot: null, title: "That's it!", say: "Send a note, hear the show, call home. I'm always around if you want to see it again.", end: true },
];
export const TOURS: Record<Kind, Stop[]> = { judges: JUDGES, quick: QUICK };
