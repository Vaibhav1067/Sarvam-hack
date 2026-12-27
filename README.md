# Ghar FM

**Your family's own radio station, on a cassette.** Everyone records a short voice note in their own language. Ghar FM turns the notes into one show with a host. Side A plays everybody's real voice. Side B says the same in your language. When the tape ends, it tells you who to call today, and why.

**Try it: https://ghar-fm-cracked.vercel.app** and press "Try the demo". No sign up is needed.

![Recording a note, the words Ghar FM heard, the finished show, the show playing, and learning what to say on a call](pictures/one-show.jpg)

[![Dadi on her red telephone, laughing. Watch the film, 1:26](pictures/film.jpg)](ghar-fm-ad/ghar-fm-demo.mp4)

**[Watch the film](ghar-fm-ad/ghar-fm-demo.mp4) (1:26): "Dadi never installed the app".** Every voice in it is Sarvam Bulbul, and every screen is the real app. Our first film is [here](ghar-fm-ad/ghar-fm-ad-small.mp4) (1:57).

[![Five screens from the walkthrough: the show, recording a note, sending it, Dadi's one button, and calling her](pictures/walkthrough.jpg)](ghar-fm-ad/ghar-fm-walkthrough.mp4)

**[Watch the walkthrough](ghar-fm-ad/ghar-fm-walkthrough.mp4) (0:58).** Our team going through the live demo, from pressing play to calling Dadi. Loading time is cut, and the voices are samples.

Made for the Sarvam Year-End Hackathon, track "Call Family More", by team **Cracked**: Vaibhav, Armaan ([Armaan1005](https://github.com/Armaan1005)) and Anushka.

## Why

Dadi speaks Hindi, her grandson in Chennai speaks Tamil, and the family group is full of forwards. People don't call because they don't know what to say, or in which language. One short show gives everyone the news, and one good reason to phone.

## Five minutes with the demo

1. Press "Try the demo" and play show 12. Press "Flip" for side B.
2. Press "Record", say anything in any Indian language, and send it. You see your own words, and what they mean in English. Then try "Don't worry, I just fell in the bathroom", and see Prism notice it.
3. Not sure what to say? On Home, press "Talk to the host". It asks, you answer in your own language, and you get a note in your own voice.
4. Press "Make show 13 now". A new host script is written and spoken around your note.
5. Under "Record", open "Have an old letter?" and try the sample letter, or a photo of your own.
6. Under "Shows", ask "Who fixed bikes?" in any language, and hear the moment in their voice.
7. Open "Call Dadi", press the mic and say something. You learn how to say it in Hindi. "Say it on WhatsApp" works on a laptop too.
8. On Home, press "Send it on WhatsApp". The whole show becomes one audio file in the language you pick.
9. On Home, press "A link for Dadi", make the link and send it to another phone. It opens a page with one big button: listen, speak, done.
10. On Home, "Send a video wish" has one that is already dubbed from English to Hindi, and "Plan a call" asks our Cowork tool, live.

The demo stores nothing. Only a talk with the host is kept, by Sarvam, as the page says.

## For the people who will never install an app

In most families the person we want to hear is the one who won't sign up. So nobody has to.

- **The show goes to them.** One MP3 for the family group: each real voice, then the same words in their language. The browser mixes it ([`mix.ts`](ghar-fm/src/lib/mix.ts)), so the finished file never passes through our server.
- **They answer with one button.** A link greets them by name, reads a question aloud in their language, records the answer and sends it. If you asked them something in your last note, they hear it in your real voice. The same link works every week ([`bolo.tsx`](ghar-fm/src/app/bolo.tsx)).

## What Sarvam does in it

Eleven Sarvam products, and each one has a job:

| Sarvam product | What it does here | Code |
|---|---|---|
| Saaras (speech to text) | Writes down every voice note and finds its language | [`sarvam.ts`](ghar-fm/src/server/sarvam.ts) |
| Mayura (translation) and Transliterate | Puts notes in each listener's language, and spells a sentence so that you can say it | [`sarvam.ts`](ghar-fm/src/server/sarvam.ts) |
| Sarvam 105B | Writes the show: title, host lines, who to call and why | [`host.ts`](ghar-fm/src/server/host.ts) |
| Bulbul (text to speech) | The host, side B, letters and call practice | [`sarvam.ts`](ghar-fm/src/server/sarvam.ts) |
| Prism | Hears when somebody may need help. That person is called first, and the host makes no jokes about it. After you send a note, the app shows what Prism heard | [`prism.ts`](ghar-fm/src/server/prism.ts) |
| Document AI | Reads a photo of an old letter, which then becomes a track on the show | [`letter.ts`](ghar-fm/src/server/letter.ts) |
| Dictate | Say it instead of typing it | [`dictate.ts`](ghar-fm/src/server/dictate.ts) |
| Token Factory (embeddings) | Finds a moment by what it means, in any language | [`meaning.ts`](ghar-fm/src/server/meaning.ts) |
| Content Studio (dubbing) | A video wish of up to 15 seconds, in their language. The demo shows one that is already dubbed, and signed-up families make their own | [`dub.ts`](ghar-fm/src/server/dub.ts) |
| Voice Agents | Talk to the host. It asks your family's question, listens, asks once more, reads the story back and says goodbye. The host is then cut out, and only your own voice goes on the show | [`talk.ts`](ghar-fm/src/server/talk.ts), [`talk.web.ts`](ghar-fm/src/lib/talk.web.ts) |
| Cowork | Finds a free time in your calendar, and Ghar FM gives it the words. The demo can ask the same tool, live | [`cowork.ts`](ghar-fm/src/server/cowork.ts) |

You can speak any language that Saaras knows. You can listen in eleven languages: English, Hindi, Tamil, Bengali, Telugu, Marathi, Gujarati, Kannada, Malayalam, Punjabi and Odia. The app itself, down to the handwriting on the cassette, is in your language too. Sarvam 105B translated its words, with the Hindi beside each line to show what it means (`scripts/make-words.mts`).

## Run the app

You need Node.js 22 (22.13 or newer), 24 (24.3 or newer) or 26, and a free key from the [Sarvam dashboard](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/Vaibhav1067/Sarvam-hack.git
cd Sarvam-hack/ghar-fm
npm ci
cp .env.example .env   # then put your own Sarvam key in .env
npx expo start --port 8092
```

Press `w` for the browser, or scan the code with Expo Go. The sample show plays without a key. Everything new needs one.

| Setting | What it is |
|---|---|
| `SARVAM_API_KEY` | Your Sarvam key. It stays on the server |
| `SARVAM_VOICE_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_AGENT_ID` | Only for "Talk to the host". The key comes from the Voice Agents settings and is not the key above. Without these, everything else works |
| `VIDEO_WISHES` | Set it to `off` to stop video wishes, which cost the most credits |
| `EXPO_PUBLIC_SITE` | The address of your copy. On Vercel it fills itself in |

To put it on Vercel, import the repository, choose `ghar-fm` as the root directory, and add `SARVAM_API_KEY`.

To check the Sarvam features that a demo visitor can use against a running server, for about 8 credits:

```bash
npx tsx scripts/check-sarvam.mts http://localhost:8092 assets/sample/letter.jpg
```

## How it is built

Expo SDK 58 and React, one code base for web, iPhone and Android. The app calls its own small server, and only that server knows the Sarvam key. The server stores no notes, words or shows. Families are stored in Supabase as sealed rows.

| Folder | What it is |
|---|---|
| `ghar-fm/` | The app |
| `ghar-fm-players/` | Where the pictures of the 11 players are drawn |
| `ghar-fm-ad/` | The films, and how [the demo](ghar-fm-ad/demo) and [the first one](ghar-fm-ad/source) are made |
| `ghar-fm-prototype/` | The clickable prototype before the app |
| `ghar-fm-app/` | The first five designs to choose from |
| `pictures/` | Screenshots along the way |

### How a note becomes a show

```mermaid
%%{init: {"theme":"base","themeVariables":{"primaryColor":"#ffe0ea","primaryBorderColor":"#d61c63","primaryTextColor":"#241a2e","lineColor":"#5a4a60","fontSize":"15px"}}}%%
flowchart TD
  A["Dadi records a note"] --> B["Saaras writes it down and finds the language"]
  B --> C["Mayura puts it in English"]
  C --> D["Prism: did something happen to her?"]
  D --> E["The phone locks the note and saves it"]
  E --> F["Somebody presses Make show"]
  F --> G["Sarvam 105B writes the host's lines, who to call and why"]
  G --> H["Side A: the real voices"]
  G --> I["Side B: Mayura and Bulbul say it in your language"]
  H --> J["Call home"]
  I --> J
```

If somebody speaks a language that Mayura does not know, Sarvam Translate takes its place. If Prism does not answer, the note still goes on the show. The steps are in [`store.ts`](ghar-fm/src/lib/store.ts), in `sendNote` and `makeShow`.

### Details that took some care

- **Two translators.** What somebody says at home goes through Mayura in everyday words. A written letter goes through Sarvam Translate, which is formal and knows more languages ([`sarvam.ts`](ghar-fm/src/server/sarvam.ts)).
- **Locked on the phone.** A note goes to Sarvam once, to be written down. The copy we save is encrypted on the phone first, and goes straight to Supabase without passing through our server ([`vault.ts`](ghar-fm/src/lib/vault.ts)).
- **A key that opens little.** Cowork's key is signed for one family and opens two tools. It cannot reach a recording ([`cowork.ts`](ghar-fm/src/server/cowork.ts)).
- **When to worry.** Our first question to Prism, "does the speaker sound unwell?", missed most falls that came with a "don't worry", because they do not sound unwell. So now we ask what happened, not how it sounds, and we give Prism the speaker's own words as well as the English: a translation can turn "I fell" into "she fell". On 45 test sentences in ten languages it gets 43 right ([`check-prism.mts`](ghar-fm/scripts/check-prism.mts)). It still misses "my medicine has run out, but it's alright".
- **Videos are measured, not trusted.** The server reads the length from the file itself before it pays for dubbing ([`video.ts`](ghar-fm/src/server/video.ts)).
- **A retry is not a second bill.** If the network drops while a letter is being sent, the automatic retry carries the same key, so Document AI does not start a second job ([`letter.ts`](ghar-fm/src/server/letter.ts)).

## Plan a call with Sarvam Cowork

Ghar FM is also a connector (an MCP server) for [Sarvam Cowork](https://indus.sarvam.ai/indus). Cowork finds a free time in your calendar, and Ghar FM gives it the words.

1. In the app, open "Profile and settings", then "Plan calls with Cowork", and copy the address and your key.
2. In Cowork, open Connectors and choose Add Custom MCP. Paste the address, choose "API key, one shared key for everyone", and paste the key.
3. Connect your calendar in Cowork, then ask: "Use Ghar FM to plan a call to Dadi."

| Tool | What Cowork gets from it |
|---|---|
| `plan_family_call` | The first sentence in their language, how to say it, and a note for the calendar event (Mayura and Transliterate) |
| `write_family_show` | A short radio script from the news you give it, and who to phone (Sarvam 105B) |

The code is in [`cowork.ts`](ghar-fm/src/server/cowork.ts) and [`cowork+api.ts`](ghar-fm/src/app/api/cowork+api.ts). To check a running server: `npx tsx --env-file=.env scripts/check-cowork.mts http://localhost:8092`

## Privacy

Saved recordings are locked with the family's own key before they are stored in Supabase, and we cannot open them. While a show is being made, a note passes through our server and Sarvam for a moment to be written down and translated. Photos of letters and video wishes pass through in the same way, and we do not store them.

A link for Dadi holds the family's code behind the `#`, which browsers do not send to any server. Whoever has the link can open the family's recordings, so it is as private as the code itself. A show sent as an audio file is not locked any more, and the app says so before you send it.

A talk with the host is different: Sarvam keeps the sound and the words of it in the account that runs Ghar FM. The page says so before you start, and a note that you record yourself is not kept there.

No voice is ever cloned. Cowork gets a key of its own, which cannot open, list or change recordings.

## Where it stands (December 28, 2026)

- The features in the table were run against the real Sarvam services: recording, the show, letters, dictation, search and the call helper in a browser as a demo visitor, and a video wish, English to Hindi, as a signed-up family. The same was then repeated on the live link. The Cowork connector was checked with our own script.
- "Talk to the host" was held for real on the live link: the agent greeted in English, went over to Hindi with its guest, asked once more, got a yes and said goodbye in 54 seconds. The guest was a Bulbul voice played into the browser's microphone. It has not been tried yet with a person in a noisy room, or on a phone. It works in a browser, not in Expo Go.
- On the web, tested in Chrome at phone sizes. An earlier version was used on a real iPhone in Expo Go. The letter and video screens have not been tried on an iPhone or Android phone yet.
- Sending a show as an audio file and the link for Dadi were tested in Chrome on a computer, as a demo visitor and as a signed-up family. The last step, choosing WhatsApp in a phone's share menu, has not been tried on a real phone yet. Both need the web app, not Expo Go.
- The first time a link for Dadi is opened, it takes about nine seconds until her question appears, because the question is translated and spoken at that moment. We timed it twice, in Chrome.
- The steps under "Run the app" were followed on Windows from a fresh copy of this repository, without a key: the app starts, and a new recording gets a clear message that the key is missing.
- 11 players to choose from under "Profile and settings".
- The people in the films are invented. In the demo film and the walkthrough all voices are Sarvam Bulbul. The first film uses other computer voices.
