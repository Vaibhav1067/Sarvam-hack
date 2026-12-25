# Ghar FM

**Your family's own radio show, in everyone's language.**

Built by team Cracked (Vaibhav, Armaan and Anushka) for the Sarvam Year-End Hackathon, track "Call Family More".

![Four phone screens: the front page with a circle for each language, the family room where one person has not spoken yet, a voice note being recorded, and an episode being made](docs/screens.jpg)

Family members each record a short voice note in their own language. Ghar FM turns the notes into one short radio episode with a warm host, and every listener hears it in their own language. The speaker's real voice plays first, then the translation. The episode ends with a reason to call someone and a big Call button.

Every voice is a circle in its own colour, and yellow is always your language. Where the circles overlap, you understand each other.

## How Sarvam is used

| Product | What it does here | Code |
|---|---|---|
| Saaras | Writes down each voice note and detects its language | [`transcribe.ts`](src/lib/sarvam/transcribe.ts) |
| Sarvam 105B | Writes the host's script and picks someone to call | [`chat.ts`](src/lib/sarvam/chat.ts) |
| Mayura | Translates the notes and the script | [`translate.ts`](src/lib/sarvam/translate.ts) |
| Bulbul | Speaks the host and the translations | [`speak.ts`](src/lib/sarvam/speak.ts) |
| Sarvam Prism | Notices when a note sounds worrying, so the family is asked to call, and tells the host the mood | [`decide.ts`](src/lib/sarvam/decide.ts) |
| Token Factory (EmbeddingGemma 2) | Finds an old family story by what it means | [`embed.ts`](src/lib/sarvam/embed.ts) |
| Document AI | Reads a photo of an old letter or recipe for the show | [`read.ts`](src/lib/sarvam/read.ts) |
| Dictate | Lets you speak a question instead of typing it | [`dictate.ts`](src/lib/sarvam/dictate.ts) |
| Dubbing API | Dubs a 15 second video wish into the family's languages, with a preset voice and never a cloned one | [`dub.ts`](src/lib/sarvam/dub.ts) |
| Voice Agents | Phones family members who have no smartphone | [`client.ts`](src/lib/phone/client.ts) |

## Where it stands (December 25, 2026)

- Runs on a computer in offline mode, with a local database and a stand-in for Sarvam: starting and joining a family, recording, making an episode, listening in another language, letters, video wishes and the call screen.
- Every Sarvam product above except Voice Agents has answered a real call, tried one at a time with invented test data. A whole episode has not been made with the real services yet.
- The voice agent is written, but has not phoned anyone yet. Video wishes are off unless `VIDEO_WISHES_ENABLED` is set, because dubbing costs far more than the rest.
- The app is not online yet.

## Languages

You can listen in Hindi, English, Tamil, Telugu, Kannada, Marathi, Bengali, Gujarati, Punjabi, Malayalam and Odia.

## Try it

You need Node.js 22 or newer. No key or account is needed, and nothing is spent.

```bash
git clone https://github.com/Vaibhav1067/Sarvam-hack.git
cd Sarvam-hack
npm ci
npm run dev:offline
```

Open http://localhost:3000, choose "Join with a code" and enter `MANGO-SAMPLE22`, the code of an invented family. In this mode the voices are test tones and the translations are marked, such as `[ta]`.
