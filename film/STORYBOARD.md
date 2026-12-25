# The launch film

48 seconds, 1920x1080, 30 fps, made for X. It works with the sound off and is better with it on.

## The idea

Dadi says fifteen words in Hindi and her grandson, who speaks Tamil, understands none of them, until his circle slides over hers and her words become his. We fly through the site that does this, he calls her, she asks "खाना खाया?", and this time he needs no help.

"15 words. He understood 0." at the start becomes "2 words. He understood both." at the end.

## Who is in it

- **Dadi (Asha, Hindi)**: a pink circle with अ, and a smaller one behind her head, her hair bun. No face. She talks by squashing and stretching, and the bun follows a moment late.
- **Kavin (Tamil)**: yellow when he listens, because yellow is always the listener, and orange when he speaks, as on the site.
- **Meera (English)**: orchid.

The family is invented and the voices are made with Bulbul. A label says so from the first frame to the last.

## Scenes

A beat is half a second. Almost every cut is on one.

| Scene | Start | Length | What we see | Words | Way out | File |
|---|---|---|---|---|---|---|
| flood | 0 | 4.75 | Frame 0 stands still and sharp, because X may show it before the film plays: Dadi, huge, and her first word in the air. Then her words fly past the lens and press Kavin flat | आज मैंने आम का अचार डाला है। बिल्कुल वैसा, जैसा तुम्हारे दादाजी को पसंद था। | Push to Kavin | opening.js |
| quiet | 4.75 | 2 | Silence. Kavin as flat as a chapati. Then he pops up and the paragraph is thrown off | ம்ம். Mm-hm. 15 words. He understood 0. | He fills the frame | opening.js |
| lens | 6.75 | 3.75 | Yellow crosses pink. Under it her Hindi is Tamil, and behind it the English is uncovered | Both languages, and Today I made mango pickle, just the way your grandfather liked it. | Dive into the overlap | opening.js |
| home | 10.5 | 3.5 | Out of the same overlap on the front page. The circles burst from the phone and say hello on the jingle's four notes | Ghar FM. Your family's own radio show, in everyone's language. | Dive into pink | site.js |
| room | 14 | 2.5 | The family room as a landscape. Two circles fill, then the empty one, his, and the page rings | Everyone leaves one voice note. | Dive into his circle | site.js |
| record | 16.5 | 2.5 | His page on orange paper. Each word knocks the phone. Salt rains | கொஞ்சம் உப்பு அதிகம்! A little too much salt! Saaras writes his words down | His circle fills the frame | site.js |
| making | 19 | 2.5 | The circles hang in the air, seen from the side, and fall into one picture | It becomes one radio show. Sarvam 105B, Mayura, Bulbul | Dive into yellow | site.js |
| player | 21.5 | 3.83 | The phone is a lamp, and her voice sends out rings as wide as it is loud. The word being spoken stands on the right, the one before it on the left. In a macro move yellow slides over Dadi, and the words are Tamil | Her voice first. Then your language. | Dive into yellow | site.js |
| languages | 25.33 | 3.67 | One circle locked in the middle. Eleven greetings cut through it, three to a beat, on fields of equal brightness. The last stops at 27 and the others burst out around it | 11 greetings. 11 languages. One family | Yellow fills the frame | more.js |
| letter | 29 | 2.7 | An old letter flies from the phone and unfolds twice: ruled lines, worn folds, a stamp. Yellow runs down the page, and every line it passes is Tamil. Then it stays still for 1.5 seconds | Old letters, read aloud. Document AI reads the page | Night falls | more.js |
| wish | 31.7 | 2.3 | New Year's night. Dadi's video, drawn, and fireworks made of circles | नया साल मुबारक! புத்தாண்டு வாழ்த்துகள்! Happy New Year! Video wishes, in their language. | A white burst | more.js |
| crowd | 34 | 4 | New Year is over, one circle is left. A wave of sound leaves it and wakes a field of hundreds of circles, which dance to the beat. The camera flies low over them, whips up, and from above they are one word. Then all of them run together into one: Kavin, alone, in silence | घर. Ghar means home. | Kavin alone | crowd.js |
| call | 38 | 3.2 | Kavin becomes "you" on the call page. The button is pressed, the phone falls away, and three are left: her outline, the ringing button, and Kavin, waiting. Slowly closer, and darker | Then, a reason to call. | She answers | ending.js |
| khana | 41.2 | 2.8 | Her outline fills. He leans on her | खाना खाया? Have you eaten? 2 words. He understood both. | He fills the frame | ending.js |
| end | 44 | 4 | The sparrow flies in, lands, turns its head, sings one ring of sound, and blinks | Now call yours. The name, the team, the tag, the address, the Sarvam products | The ring grows until the last frame | ending.js |

The mark is the house sparrow of the app. `sparrow.js` holds its exact shapes, and every phone and the end card use it. All times come from `timing.js`.

## Rules of motion

- Things have weight: they arrive fast and settle once.
- Every cut goes through a circle or a colour that fills the frame. No cross-fades and no slide changes. While one colour fills the frame, circles rush through it, so no cut is empty.
- Overlap means understanding. Yellow always belongs to the listener.
- Words arrive whole. Splitting an Indic word breaks its shaping.
- quiet, call and khana are nearly still, so that the rest hits harder.
- Every frame depends only on its time. Random numbers come from fixed seeds.

## Sound

Made by code in `sound.mjs`, in D major at 120 beats a minute, from the four notes of the app's jingle. No music while Dadi talks, a real silence after her, the jingle whole at 10.5, the groove from 14 to 37. Its greatest chord falls on the word घर at 36, and a second and a half later there is nothing. Then a tap, the ringing, his heart and her voice, and at the end the chirp of a sparrow, made by code too. Loudness is -15 LUFS.

The four spoken lines are in `lines.json`. Two are heard twice, in shot "player". Their files are not in the repository.

## How to make it

```
node film/capture.mjs http://localhost:3105       pictures of the pages, with the app running offline
node film/sound.mjs tmp/film.wav tmp/lines        the sound, and how the circles move to it
node film/render.mjs film.mp4 --samples 40 --sound tmp/film.wav
node film/render.mjs draft.mp4 --scale 0.5 --fps 15 --samples 10
node film/render.mjs --still 7.5 still.png
node film/render.mjs --sheet sheet.jpg --every 1
```

It needs Chrome, ffmpeg and Node, and no package. Opening `film/index.html` through any local web server plays it without sound.

## What was cut, and why

- The voice agent's phone call: it has not answered a real call yet.
- Photographs and faces: the family is invented, so it stays drawn.
- A narrator, user numbers, quotes and "live now".
