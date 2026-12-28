# How the demo film is made

"Dadi never installed the app", 1:26. The rooms of [the first film](../source) with new, smooth people in them, drawn with three.js, one frame at a time, in Chrome. Every voice is Sarvam Bulbul. Every app screen is the real app, filmed as a demo visitor with the real Sarvam services behind it.

The Prism moment is real too. The app heard the very recording of Dadi that plays in the film, and answered "Sarvam Prism noticed this". Our first try did not notice her fall, which led to the fix described in the [details that took some care](../../docs/how-it-works.md#details-that-took-some-care).

1. Take the shared parts from the first film: `cp -r ../source/{art,snd,sets.js,none.js,server.mjs,render.mjs,stills.mjs,join.sh,package.json,package-lock.json} .`
2. `npm install --legacy-peer-deps`
3. `node server.mjs` and leave it running
4. `node shoot.mjs` films the running app into `clips/` (start it in `../../ghar-fm` on port 8092 first). The clips are not in the repo, because they are 82 MB. The microphone hears `mic_d1.wav` and `mic_d2.wav`: `voices/d1.wav` and `voices/d2.wav` at 48,000 Hz with a second of silence after them
5. `python plan.py`, then `python sound.py` makes `mix.wav` (needs numpy and scipy)
6. `node render.mjs 2` draws the film into `pieces/`, and `bash join.sh film.mp4 21` joins picture and sound

| File | What it holds |
|---|---|
| `shots-a.js` | Dadi's house |
| `shots-b.js` | Meera, her parents, the title, the voice over the land, the end card |
| `kit.js` | The people: faces, hands, hair, clothes, and how they move |
| `film.js` | The engine: light, colour, the blurred background, captions, the big phone |
| `translate.mjs` | Dadi's line in ten languages, from Mayura. The film shows these answers, with Bengali from the `modern-colloquial` mode |
| `plan.py`, `plan.json` | When each line plays, the captions, and how far a mouth opens |
| `voices.mjs`, `voices/` | The lines, the Bulbul speakers, and the recordings. Each one is played to Saaras to check it |
| `sound.py` | Music, sound effects and the mix. The tune steps back whenever somebody speaks |

The outdoor recordings are the ones listed in [the first film's README](../source/README.md). The people in the film are invented.
