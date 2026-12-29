# How Ghar FM works

The longer story behind the [README](../README.md).

## How a note becomes a show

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

If somebody speaks a language that Mayura does not know, Sarvam Translate takes its place. If Prism does not answer, the note still goes on the show. The steps are in [`store.ts`](../ghar-fm/src/lib/store.ts), in `sendNote` and `makeShow`.

## Details that took some care

- **Two translators.** What somebody says at home goes through Mayura in everyday words. A written letter goes through Sarvam Translate, which is formal and knows more languages ([`sarvam.ts`](../ghar-fm/src/server/sarvam.ts)).
- **Locked on the phone.** A note goes to Sarvam once, to be written down. The copy we save is encrypted on the phone first, and goes straight to Supabase without passing through our server ([`vault.ts`](../ghar-fm/src/lib/vault.ts)).
- **A key that opens little.** Cowork's key is signed for one family and opens two tools. It cannot reach a recording ([`cowork.ts`](../ghar-fm/src/server/cowork.ts)).
- **When to worry.** Our first question to Prism, "does the speaker sound unwell?", missed most falls that came with a "don't worry", because they do not sound unwell. So now we ask what happened, not how it sounds, and we give Prism the speaker's own words as well as the English: a translation can turn "I fell" into "she fell". On 45 test sentences in ten languages it gets 43 right ([`check-prism.mts`](../ghar-fm/scripts/check-prism.mts)). It still misses "my medicine has run out, but it's alright".
- **Videos are measured, not trusted.** The server reads the length from the file itself before it pays for dubbing ([`video.ts`](../ghar-fm/src/server/video.ts)).
- **Dadi never waits for a voice.** Her page shows the question at once, and its voice starts when it arrives. If the voice does not come at all, she can still read, press and speak ([`bolo.tsx`](../ghar-fm/src/app/bolo.tsx)).
- **A retry is not a second bill.** If the network drops while a letter is being sent, the automatic retry carries the same key, so Document AI does not start a second job ([`letter.ts`](../ghar-fm/src/server/letter.ts)).
- **A new host every week.** The rules for Sarvam 105B once had one example sentence for the opening and one for the ending. So every show opened and ended with them. Now it sees a finished show of another family, a different one each time, and a gentle one in a week with bad news ([`host.ts`](../ghar-fm/src/server/host.ts)). In 24 test shows for four sample families, no opening came twice.
- **Small letters.** One whole font is 2 MB, because it holds the letters of ten scripts. On the web each script is its own small file, and the browser fetches only what is on the page ([`fonts.web.ts`](../ghar-fm/src/ui/fonts.web.ts)).

## Settings

| Setting | What it is |
|---|---|
| `SARVAM_API_KEY` | Your Sarvam key. It stays on the server |
| `SARVAM_VOICE_KEY`, `SARVAM_ORG_ID`, `SARVAM_WORKSPACE_ID`, `SARVAM_AGENT_ID` | Only for "Talk to the host". The key comes from the Voice Agents settings and is not the key above. Without these, everything else works |
| `APP_SECRET` | Any long random text. Cowork keys and video wishes are then signed with it, not with the Sarvam key, so you can replace that key later. Set it before anybody makes a Cowork key: changing it makes the old ones stop working |
| `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_KEY` | Your own Supabase project, with the tables from [`supabase/`](../ghar-fm/supabase). The key is the publishable one. Without these, your copy stores its locked rows in our project |
| `VIDEO_WISHES` | Set it to `off` to stop video wishes, which cost the most credits |
| `EXPO_PUBLIC_SITE` | The address of your copy. On Vercel it fills itself in |

## Plan a call with Sarvam Cowork

Ghar FM is also a connector (an MCP server) for [Sarvam Cowork](https://indus.sarvam.ai/indus). Cowork finds a free time in your calendar, and Ghar FM gives it the words.

1. In the app, open "Profile and settings", then "Plan calls with Cowork", and copy the address and your key.
2. In Cowork, open Connectors and choose Add Custom MCP. Paste the address, choose "API key, one shared key for everyone", and paste the key.
3. Connect your calendar in Cowork, then ask: "Use Ghar FM to plan a call to Dadi."

| Tool | What Cowork gets from it |
|---|---|
| `plan_family_call` | The first sentence in their language, how to say it, and a note for the calendar event (Mayura and Transliterate) |
| `write_family_show` | A short radio script from the news you give it, and who to phone (Sarvam 105B) |

The code is in [`cowork.ts`](../ghar-fm/src/server/cowork.ts) and [`cowork+api.ts`](../ghar-fm/src/app/api/cowork+api.ts). To check a running server: `npx tsx --env-file=.env scripts/check-cowork.mts http://localhost:8092`

## The two tours

Runner, a small yellow tape, shows the app. The tour for judges has 13 stops, takes under two minutes and shows every Sarvam product we use. Most answers are made live while Runner talks. The video wish was dubbed before, and dictation and "Talk to the host" are only shown, not tried. The tour is on the welcome page, and `/judges` opens it directly. The short tour has 7 stops and is behind "Show me around". In the demo both use the sample family. A family of your own gets the short one.

The stops and their words are in [`stops.ts`](../ghar-fm/src/tour/stops.ts). Runner's voice is Bulbul, in English only. After changing what Runner says, run `npx tsx --env-file=.env scripts/make-runner.mts`.

## What the tests promise

`npm test` runs 64 tests in a few seconds. They never reach the network, so they need no key and spend nothing. Each promise below was also checked the other way round: we broke the code on purpose and saw the test fail.

| Promise | Test |
|---|---|
| Only the family can open its recordings | [`vault.test.ts`](../ghar-fm/tests/vault.test.ts) |
| Dadi gets in with her link, and strangers do not | [`guest.test.ts`](../ghar-fm/tests/guest.test.ts), [`door.test.ts`](../ghar-fm/tests/door.test.ts) |
| Somebody who may need help is called first, in kind words | [`prism.test.ts`](../ghar-fm/tests/prism.test.ts), [`host.test.ts`](../ghar-fm/tests/host.test.ts) |
| No voice is cloned in a video wish, and only the family that made it can see it | [`dub.test.ts`](../ghar-fm/tests/dub.test.ts) |
| A video that did not arrive is not paid for, and its length is measured | [`dub.test.ts`](../ghar-fm/tests/dub.test.ts), [`video.test.ts`](../ghar-fm/tests/video.test.ts) |
| The browser never gets a Sarvam key when you talk to the host, and a link that is only opened does not ring the host | [`talk.test.ts`](../ghar-fm/tests/talk.test.ts) |
| A Cowork key that was changed or made up opens nothing, and a new Sarvam key locks nobody out if `APP_SECRET` is set | [`cowork.test.ts`](../ghar-fm/tests/cowork.test.ts) |

The rest cover speech, search, dictation and letters. They test our own code, not how well Sarvam understands. For that, `scripts/check-prism.mts` asks the real Prism about 45 sentences.

## Privacy

Saved recordings are locked with the family's own key before they are stored in Supabase, and we cannot open them. While a show is being made, a note passes through our server and Sarvam for a moment to be written down and translated. Photos of letters and video wishes pass through in the same way, and we do not store them.

A link for Dadi holds the family's code behind the `#`, which browsers do not send to any server. Whoever has the link can open the family's recordings, so it is as private as the code itself. A show sent as an audio file is not locked any more, and the app says so before you send it.

A talk with the host is different: Sarvam keeps the sound and the words of it in the account that runs Ghar FM. The page says so before you start, and a note that you record yourself is not kept there.

No voice is ever cloned. Cowork gets a key of its own, which cannot open, list or change recordings.
