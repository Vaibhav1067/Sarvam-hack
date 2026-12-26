# How the Ghar FM ad is made

Low poly film drawn with three.js, one frame at a time, in Chrome. The app screens are the real app, filmed with sample data.

1. `npm install --legacy-peer-deps`
2. `node server.mjs` and leave it running
3. `node shoot.mjs` films the running app into `clips/` (start it in `../../ghar-fm` on port 8092 first). The clips are not in the repo, because they are 127 MB
4. `python sound.py` makes `mix.wav` (needs numpy and scipy)
5. `node render.mjs 3` draws the film into `pieces/`. It skips pieces that already exist, so delete that folder to draw everything again
6. `bash join.sh final.mp4 20` joins picture and sound

| File | What it holds |
|---|---|
| `film.js` | Shots, cameras, colour grade, captions |
| `sets.js`, `kit.js` | Places, people and props |
| `plan.py`, `plan.json` | When each line and voice plays |
| `sound.py` | Music, sound effects and the mix |
| `snd/` | Voices and sounds. Replace `meera.raw`, `dadi.raw` or `dadaji.raw` (mono, 44100 Hz, 32 bit float) to change a voice, then update `plan.json` with `plan.py` |

The music is made in `sound.py`, so there is nothing to license.

Outdoor recordings, all CC0 from freesound.org: "crickets" by FreethinkerAnon (129678), "Single Car Pass_City Ambience" by Hupguy (138277), "Soft Wind Blowing" by Aeonemi (180328), "Birds Outside Farm" by alegemaate (233256), "Tanger_park_birds_wind" by ggc9 (233507), "distant_dog" by Heigh-hoo (54545).
