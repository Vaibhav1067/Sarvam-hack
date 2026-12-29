# Ghar FM

**Your family's own radio station, on a cassette.** Everyone records a short voice note in their own language. Ghar FM turns the notes into one show with a host. Side A plays everybody's real voice. Side B says the same in your language. When the tape ends, it tells you who to call today, and why.

**Try it: https://ghar-fm-cracked.vercel.app** and press "Try the demo". No sign up is needed.

> **Judging? [Take the 5-minute tour](https://ghar-fm-cracked.vercel.app/judges).** It shows all 11 Sarvam products at work, with no sign up.

[![Dadi on her red telephone, laughing. Watch the film, 1:26](pictures/film.jpg)](https://ghar-fm-cracked.vercel.app/film.mp4)

**[Watch the film](https://ghar-fm-cracked.vercel.app/film.mp4)** (1:26), or **[a walkthrough of the app](https://ghar-fm-cracked.vercel.app/walkthrough.mp4)** (0:58).

![Recording a note, the words Ghar FM heard, the finished show, the show playing, and learning what to say on a call](pictures/one-show.jpg)

Made for the Sarvam Year-End Hackathon, track "Call Family More", by team **Cracked**: Vaibhav, Armaan ([Armaan1005](https://github.com/Armaan1005)) and Anushka.

## Why

Dadi speaks Hindi, her grandson in Chennai speaks Tamil, and the family group is full of forwards. People don't call because they don't know what to say, or in which language. One short show gives everyone the news, and one good reason to phone.

In most families the person we want to hear is the one who won't sign up. So nobody has to. Dadi gets a link. It greets her by name, reads a question aloud in her language, and has one big button to answer. The finished show goes to the family group as one audio file.

## Three minutes with the demo

1. Press "Try the demo" and play show 12. Press "Flip" for side B.
2. Press "Record", say anything in any Indian language, and send it. Then try "Don't worry, I just fell in the bathroom", and see Prism notice it.
3. Press "Make show 13 now". A new host script is written and spoken around your note.
4. On Home, press "Talk to the host". It asks, you answer, and you get a note in your own voice.
5. On Home, press "A link for Dadi", then "See what they see".

Home also has an old letter to read, a moment to find, a line to learn, a video wish and a call to plan. The demo stores nothing. Only a talk with the host is kept, by Sarvam, as the page says.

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

[How a note becomes a show](docs/how-it-works.md), with a drawing, the details that took some care, the Cowork connector and all settings.

## Run the app

You need Node.js 22 (22.13 or newer), 24 (24.3 or newer) or 26, and a free key from the [Sarvam dashboard](https://dashboard.sarvam.ai).

```bash
git clone https://github.com/Vaibhav1067/ghar-fm.git
cd ghar-fm/ghar-fm
npm ci
cp .env.example .env   # then put your own Sarvam key in .env
npx expo start --port 8092
```

Press `w` for the browser, or scan the code with Expo Go. The sample show plays without a key. Everything new needs one.

`npm test` checks the parts that would hurt a family if they broke: the lock on the recordings, Dadi's link, who gets through the door, who is to be called first, and that no voice is ever cloned. It needs no key and spends nothing. Here is [what the 64 tests promise](docs/how-it-works.md#what-the-tests-promise). Vercel runs it before every deploy, and a failing test stops the deploy.

To put your own copy on Vercel, import the repository, choose `ghar-fm` as the root directory, and add `SARVAM_API_KEY`.

## How it is built

Expo SDK 58 and React, one code base for web, iPhone and Android. The app calls its own small server, and only that server knows the Sarvam key.

| Folder | What it is |
|---|---|
| `ghar-fm/` | The app, its server and its tests |
| `docs/` | How it works, in more detail |
| `ghar-fm-ad/` | The films, and how [the demo](ghar-fm-ad/demo) and [the first one](ghar-fm-ad/source) are made |
| `design/` | The designs that came before the app |

## Privacy

- Saved recordings are locked with the family's own key, on the phone, before they are stored in Supabase. We cannot open them.
- To be written down and translated, a note passes through our server and Sarvam once. Our server does not store it.
- A link for Dadi is as private as the family's code. Whoever has it can open the family's recordings.
- No voice is ever cloned.

[More about privacy](docs/how-it-works.md#privacy)

## Where it stands (December 29, 2026)

- **Tried with the real Sarvam services, on the live link:** recording, the show, letters, dictation, search, the call helper and "Talk to the host", as a demo visitor in Chrome. A video wish, English to Hindi, as a signed-up family. The Cowork connector with our own script.
- **Tried in Chrome:** the tour for judges at laptop and phone sizes, and on the live link at phone size. The short tour on our own computer.
- **Not tried yet:** the tours, the letter and the video screens on a real phone, choosing WhatsApp in a phone's share menu, and "Talk to the host" with a person in a noisy room. Until now it has talked with a Bulbul voice.
- "Talk to the host", the audio file and the link for Dadi need the web app, not Expo Go.
- The people in the films are invented. In the demo film and the walkthrough all voices are Sarvam Bulbul. The first film uses other computer voices.

built for families.

## License

[MIT](LICENSE). The fonts have licenses of their own.
