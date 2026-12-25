# Ghar FM

**Your family's own radio show, in everyone's language.**

Built by Vaibhav for the Sarvam Year-End Hackathon, track "Call Family More".

![Four phone screens: the front page, Asha speaking Hindi in her real voice, the same words in Tamil, and a big button to call her](docs/screens.jpg)

Family members each record a short voice note in their own language. Ghar FM turns the notes into one short radio episode with a warm host, and every listener hears it in their own language. The speaker's real voice plays first, then the translation. The episode ends with a reason to call someone and a big Call button.

Every voice is a circle in its own colour, and yellow is always your language. Where the circles overlap, you understand each other.

## How Sarvam is used

| Product | What it does here | Code |
|---|---|---|
| Saaras | Writes down each voice note and detects its language | [`transcribe.ts`](src/lib/sarvam/transcribe.ts) |
| Sarvam 105B | Writes the host's script and picks someone to call | [`chat.ts`](src/lib/sarvam/chat.ts) |
| Mayura | Translates the notes and the script | [`translate.ts`](src/lib/sarvam/translate.ts) |
| Bulbul | Speaks the host and the translations | [`speak.ts`](src/lib/sarvam/speak.ts) |
| Voice Agents | Phones family members who have no smartphone | [`client.ts`](src/lib/phone/client.ts) |

## Where it stands (December 25, 2026)

- Runs on a computer in offline mode, with a local database and a stand-in for Sarvam: starting and joining a family, recording, making an episode, listening in another language and the call screen.
- A first real call to Sarvam 105B works. The voice products and the phone agent are written, but have not run against the real services yet.
- Some screens still have the old design. The app is not online yet.

## Try it

You need Node.js 22 or newer. No key or account is needed, and nothing is spent.

```bash
git clone https://github.com/Vaibhav1067/Sarvam-hack.git
cd Sarvam-hack
npm ci
npm run dev:offline
```

Open http://localhost:3000, choose "Join with a code" and enter `MANGO-SAMPLE22`, the code of an invented family. In this mode the voices are test tones and the translations are marked, such as `[ta]`.
