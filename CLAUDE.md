# Ghar FM

A project for the Sarvam Year-End Hackathon, track "Call Family More". Built by team Cracked: Vaibhav, Armaan and Anushka.

Family members each record a short voice note in their own language. Ghar FM turns the notes into one short radio episode with a warm host, and every listener hears it in their own language. Each speaker's real voice plays first. The episode ends with a reason to call someone and a big Call button. Family members without a smartphone can take part through a phone call from a voice agent.

## Stack

Next.js (App Router, strict TypeScript), Tailwind CSS, Supabase (Postgres and private Storage), Vercel. Zod validates, Vitest tests. Do not add another service without asking.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Run the app with the services in `.env` |
| `npm run dev:offline` | Run the app with a local database and a fake Sarvam. Spends nothing |
| `npm run lint`, `typecheck`, `test`, `build` | The four checks. All must pass before a merge |
| `npm run hello-sarvam` | One real chat call, to prove the key works |
| `npm run try-voice -- file.m4a ta-IN` | One real voice note through the whole pipeline |
| `npm run try-episode -- a.m4a b.m4a` | One real episode from local files |
| `npm run build-demo` | Make the audio of the public demo episode, once |

## Folders

```
supabase/migrations/   SQL, applied in order. Never edit one that has been applied
src/lib/contract.ts    Every shape that crosses the network
src/lib/session.ts     Signed family cookie
src/lib/db/            All database and storage access
src/lib/sarvam/        One small file per Sarvam product, plus the shared client
src/lib/episode/       Script, segments, advance, read
src/lib/phone/         Voice agent calls and webhook
src/lib/server/        Route helpers: sessions, limits, errors
src/app/api/           Routes. Thin: check, call the library, answer
src/app/ src/components/  Screens
scripts/               Command line tools and the offline services
tests/                 Never spend credits
```

## Rules

- Read this file and `src/lib/contract.ts` before any work.
- Do not change `contract.ts` or an applied migration without saying so first. Add a new migration instead.
- Never print, log or commit secrets. Sarvam keys are server side only.
- Never commit a real person's name, phone number or voice. Use invented sample data.
- Do not invent API fields. Read the Sarvam docs page when unsure.
- Do not claim something works unless you ran it. Say clearly what was not tested.
- Small commits with clear messages. No Co-Authored-By line for any AI, and no AI as a collaborator or contributor.
- Work on branches named `voice/...` or `app/...` and merge them into `main`.
- Every route checks that the data requested belongs to the family in the cookie.

## Sarvam API facts (checked against the docs on Dec 25, 2026)

Speech, translation and chat use `https://api.sarvam.ai` with the header `api-subscription-key`.

- **Speech to text**: `POST /speech-to-text`, multipart. `file`, `model` "saaras:v4", `mode` "transcribe". Leave out `language_code` to detect it. Returns `transcript` and `language_code` (can be null). Hard limit of 30 seconds.
- **Translate**: `POST /translate`. `input`, `source_language_code`, `target_language_code`, `model` "mayura:v1", `mode` "modern-colloquial", optional `speaker_gender`. Returns `translated_text`. Limit of 1,000 characters. Mayura covers 11 languages. "sarvam-translate:v1" covers 23, formal mode only, 2,000 characters.
- **Chat**: `POST /v2/chat/completions`, in the SDK `client.chat.completionsV2`. Model "sarvam-105b". Supports `response_format` json_schema with strict true. Always set `max_tokens`. Reasoning tokens count towards it, so a small value can return empty content. JSON arrives as a string in `message.content`.
- **Text to speech**: `POST /text-to-speech`. `text` (2,500 characters), `language_code`, `model` "bulbul:v4-flash", `speaker`, `output_audio_codec` "mp3". Returns `audios`, an array of base64 strings. A speaker that does not fit the model returns 400.
- **Prism**: `client.decisions.create`, model "sarvam-prism", `state` and `questions` of type noul, choice or score. A noul answers with the probability of yes.
- **Embeddings**: `POST /v2/embeddings`, model "embeddinggemma-2", not in the SDK. 768 numbers of length 1. Texts need the prefix `title: none | text: `, questions `task: search result | query: `.
- **Dictate**: `client.dictate.transcribe`, up to 30 seconds. `text` is the tidy version. Calls Odia "or-IN".
- **Document AI**: `client.docAi.parse`, then `getStatus` and `getResults`. 0.5 credits a page.
- **Dubbing**: `client.dubbing`: create, PUT the file to `upload_url` without our key, start, then `getExportStatus`. Always `voice_cloning: false`, one speaker and a preset `voice_id`. 40 credits a minute for each language. Calls Odia "or-IN".
- **Errors**: 402 means no credits, and retrying does not help. 429 with the code `seat_budget_exhausted_error` does not clear by waiting either. Retry other 429s and 5xx.
- **Voice Agents** use `https://apps.sarvam.ai` with the header `X-API-Key`, which is a different key.
  - Outbound call: `POST /api/outbounds/v1/orgs/{org}/workspaces/{ws}/outbounds`. `app_config` needs `app_id`, `app_version` and `connection_config`. Returns `attempt_id`.
  - Webhook: `status` is connected, no_answer, busy or failed. `interaction_transcript` is English only. `webhook_config`, with our metadata, is echoed back.
  - Agent output variables are strings or enums, never real booleans.
