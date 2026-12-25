# The launch film

44 seconds, 1920x1080, 30 fps, made for X. It works with the sound off and is better with it on.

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
| making | 19 | 3 | The circles hang in the air, seen from the side, and fall into one picture | It becomes one radio show. Sarvam 105B, Mayura, Bulbul | Dive into yellow | site.js |
| player | 22 | 3.83 | The words run on a ring behind the phone. The one being spoken stands still on the right, the one before it on the left, and a marker follows the transcript. Yellow lands over Dadi, and the words are Tamil | Her voice first. Then your language. | Dive into yellow | site.js |
| languages | 25.83 | 2.67 | One circle locked in the middle. Eleven greetings cut through it, three to a beat, on fields of equal brightness. The last stops at 27.5 and the others burst out around it | 11 greetings. 11 languages. One family | Yellow fills the frame | more.js |
| letter | 28.5 | 2.7 | A page flies from the phone and unfolds twice. Yellow turns it into Tamil, which stays still for 1.5 seconds | Old letters, read aloud. Document AI reads the page | Night grows from the page | more.js |
| wish | 31.2 | 2.3 | New Year's night. Dadi's video, drawn, and fireworks made of circles | नया साल मुबारक! புத்தாண்டு வாழ்த்துகள்! Happy New Year! Video wishes, in their language. | A white burst | more.js |
| call | 33.5 | 3.5 | The call page. The button is pressed and we go close. Only ringing | Then, a reason to call. | The ringing breaks off | ending.js |
| khana | 37 | 3 | The two circles behind the button become Dadi and Kavin. He leans on her | खाना खाया? Have you eaten? 2 words. He understood both. | He fills the frame | ending.js |
| end | 40 | 4 | The yellow draws back into the mark and rings | Now call yours. The name, the team, the tag, the address, the Sarvam products | Holds | ending.js |

## Rules of motion

- Things have weight: they arrive fast and settle once.
- Every cut goes through a circle or a colour that fills the frame. No cross-fades and no slide changes. While one colour fills the frame, circles rush through it, so no cut is empty.
- Overlap means understanding. Yellow always belongs to the listener.
- Words arrive whole. Splitting an Indic word breaks its shaping.
- quiet, call and khana are nearly still, so that the rest hits harder.
- Every frame depends only on its time. Random numbers come from fixed seeds.

## Sound

Made by code in `sound.mjs`, in D major at 120 beats a minute, from the four notes of the app's jingle. No music while Dadi talks, a real silence after her, the jingle whole at 10.5, the groove from 14 to 33.5, then only a tap, the ringing and her voice. Loudness is -15 LUFS.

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
