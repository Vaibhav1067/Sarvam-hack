# Ghar FM

A family radio station on a cassette, as one Expo app for web, iPhone and Android. A family's voice notes become this week's show on a cassette. You put the tape in a player, hear everyone in your own language, and call someone.

Made for the Sarvam Year-End Hackathon, track "Call Family More", by team Cracked.

Author and contributor: Armaan Patel ([Armaan1005](https://github.com/Armaan1005)).

| Folder | What it is |
|---|---|
| `ghar-fm/` | The app |
| `ghar-fm-players/` | Where the pictures of the 11 players are drawn |
| `ghar-fm-ad/` | The short film, 1:57, and how it is made |
| `ghar-fm-prototype/` | The clickable prototype before the app |
| `ghar-fm-app/` | The first five designs to choose from |
| `pictures/` | Screenshots along the way |

Try it: https://ghar-fm.vercel.app

## Run the app

You need Node.js 22 or newer.

```bash
git clone https://github.com/Vaibhav1067/Sarvam-hack.git
cd Sarvam-hack/ghar-fm
npm ci
cp .env.example .env   # then put your own Sarvam key in .env
npx expo start --port 8092
```

Press `w` for the browser, or scan the code with Expo Go. The sample family and its show work without a key. Writing down, translating and speaking a new note need one.

## Privacy

Saved recordings are locked with the family's own key before they are stored in Supabase, and we cannot open them. While a show is being made, a note passes through our server and Sarvam for a moment to be written down and translated.

## Where it stands (December 26, 2026)

- 11 players to choose from under "Profile and settings". Tested in a browser on phone, small phone and desktop sizes.
- Used on a real iPhone in Expo Go, except the ten newest players. The Android version builds, but has not been tried on a phone.
- The film uses temporary computer voices for Meera, Dadi and Dadaji.
