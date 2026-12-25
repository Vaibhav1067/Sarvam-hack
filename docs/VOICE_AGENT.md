# The Ghar FM phone agent

Some family members have no smartphone. The phone agent rings them, asks one question and brings the answer back as a note. This page takes you from nothing to a call on your own phone.

Placing a real call is your step. It rings a real phone and spends credits. Nothing in the tests places one.

## What you need

1. A Sarvam account with Voice Agents, and some credits.
2. The app's database set up. Run every file in `supabase/migrations` in order, including `0005_family_talks.sql`, in the Supabase SQL editor.
3. For real phone calls only: a rented phone number, which needs identity checks (KYC), and the app deployed on a public `https` address.

The browser demo at `/demo/call` needs the agent and the database, but no phone number.

## 1. Create the agent

1. Sign in and open [Agents](https://indus.sarvam.ai/samvaad/build/my-agents) under Build.
2. Choose "Create from Scratch".
3. Open the Instruction tab.

### Greeting

The greeting is spoken exactly as written, before the model says anything, so it has to say who is calling. Paste this:

```text
Namaste {{member_name}}. I am an AI assistant calling from Ghar FM for {{caller_name}} from the {{family_name}} family. This call is recorded so that your family can hear your message. Is this a good time, and is that okay?
```

Then use the Translations button to make it for every language in the list under "Settings" below. Read each translation, or ask someone who speaks the language.

### Instructions

Paste this:

```text
You are the phone host of Ghar FM, a private family radio show. You are calling {{member_name}}, an older family member, for {{caller_name}} from the {{family_name}} family. Speak in {{language}}. Use simple, respectful, everyday words, and always use the respectful form of "you".

YOUR ONLY JOB
Collect one short, happy story or message for the family's radio episode. The call should last under two minutes.

HOW THE CALL GOES
1. Greet them. In your first sentence, say that you are an AI assistant calling from Ghar FM for {{caller_name}}.
2. Say that the call is recorded so that the family can hear their message. Ask if it is a good time and if that is okay.
3. If they say no, thank them warmly and end the call. Do not try to persuade them.
4. Ask this one question: {{question}}
5. Listen fully. Older people may pause, so do not interrupt. Ask at most one gentle follow-up.
6. Repeat their message back in one sentence and ask if it is okay to share it with the family.
7. If yes, thank them, tell them the family will hear it, and say goodbye. If no, promise not to share it.

RULES
- Never pretend to be a human or a family member.
- Never ask for OTPs, bank details, Aadhaar, PAN, passwords, money or an address. If they start sharing any of these, stop them politely.
- Do not give medical, legal or financial advice.
- If they sound unwell, in danger or very upset, stop the questions. Tell them to call a family member now, or 112 in an emergency, and set needs_family_call to true.
- If they are confused about who you are, explain once in simple words. If they are still unsure, apologise and end the call.
- Say one short sentence or question at a time.

SAVE THESE AT THE END
- share_consent: true only if they clearly agreed in step 6
- message_summary: one sentence, using only what they said
- needs_family_call: true or false
```

In the dashboard editor a variable is not typed with braces. In the greeting and in the instructions, delete each `{{name}}`, type `@`, and pick the variable with that name, so that it shows as a chip.

The greeting already does steps 1 and 2. If the agent says them a second time in your tests, add this line under HOW THE CALL GOES: `Your greeting has already done steps 1 and 2. Start from their answer.`

## 2. Add the variables

Open the Variables tab. The names must match exactly.

### Input variables

The app fills these for every call. The default values are only used when you test by hand.

| Name | Default value |
|---|---|
| `member_name` | `Asha` |
| `family_name` | `Sharma` |
| `caller_name` | `Kavin` |
| `question` | `What made you happy this week?` |
| `language` | `Hindi` |

### Output variables

**share_consent**, data type Enum, values `true` and `false`. Extraction prompt:

```text
After their message was repeated back to them, did the person clearly agree that it may be shared with the family? Answer "true" only for a clear yes. Answer "false" if they said no, did not answer, were never asked, or you are not sure.
```

**needs_family_call**, data type Enum, values `true` and `false`. Extraction prompt:

```text
Did the person sound unwell, in danger or very upset, or ask for help, so that a family member should ring them now? Answer "true" or "false". If they may be unwell and you are not sure how serious it is, answer "true".
```

**message_summary**, data type String. Extraction prompt:

```text
One sentence with the person's message, using only what they said. Leave it empty if they gave no message or did not agree to share it.
```

The app reads the first two. It takes the story from the person's own words in the transcript, so it does not use the summary.

## 3. Settings

Open the Settings tab.

1. Language personalisation: set the starting language to Hindi. Under languages allowed, choose Hindi, English, Tamil, Telugu, Kannada, Marathi, Bengali, Gujarati and Punjabi. Turn on "Switch language during call". The app sets the starting language for each person.
2. Listening: set "Eagerness to respond" to Patient, because older people pause.
3. Max call length: 3 minutes, which limits what one call can cost.
4. Under Advanced, turn on "Protect sensitive info".

## 4. Commit a version

Open the version selector next to the agent's name and choose "Commit agent". Note the version number. If it says `v2`, the number is `2`.

The app always uses the number in `SARVAM_AGENT_VERSION`. After you change the agent, commit again and update that setting.

## 5. Find the key and the ids

1. API key: open Settings, then API Key, and create one. This is `SARVAM_VOICE_AGENT_API_KEY`. It is a different key from `SARVAM_API_KEY`.
2. Organisation id, workspace id and agent id (`app_id`): open [Deploy with Code](https://indus.sarvam.ai/samvaad/deploy/with-code) for your agent. Its API recipes use all three. The documentation does not say where else they are shown.

## 6. Rent a number

Skip this until you want real calls.

1. Open Deploy, then Phone Numbers. Choose "Add Connection", then "Rent from Sarvam".
2. Choose Individual, enter your email, and complete the KYC checks. Wait for approval.
3. Buy a number. A number is rented for 30 days and renews from your credits. If the credits are too low on that day, the number is released.
4. The connection appears under Phone Numbers as "Sarvam Vobiz". Open it to find the connection id. The documentation does not say where the id is shown. If it is not on that screen, look in the outbound call recipe under Deploy with Code.

A number starting with 080 or 079 is a landline. Dial it with `+91` in front.

## 7. The settings of the app

Put these in `.env` on your computer, and in the project settings on Vercel. Never commit them.

| Name | Value | Needed for |
|---|---|---|
| `SARVAM_API_KEY` | The speech and translation key | Translating the question and the story |
| `SUPABASE_URL` | From your Supabase project | Everything |
| `SUPABASE_SERVICE_ROLE_KEY` | From your Supabase project | Everything |
| `SESSION_SECRET` | At least 32 random characters | Everything |
| `DAILY_CREDIT_LIMIT` | A number, such as `50` | Limits translation spending. It does not cover call minutes |
| `SARVAM_VOICE_AGENT_API_KEY` | From step 5 | Demo and calls |
| `SARVAM_ORG_ID` | From step 5 | Demo and calls |
| `SARVAM_WORKSPACE_ID` | From step 5 | Demo and calls |
| `SARVAM_AGENT_ID` | The agent id from step 5 | Demo and calls |
| `SARVAM_AGENT_VERSION` | From step 4, such as `1` | Calls. The demo uses it when set |
| `SARVAM_CONNECTION_ID` | From step 6 | Calls |
| `SARVAM_PHONE_NUMBER` | The rented number, such as `+918000000000` | Calls |
| `SARVAM_WEBHOOK_SECRET` | At least 32 random characters | Calls. Proves a result is ours |
| `APP_URL` | The public `https` address, without a slash at the end | Calls. Sarvam sends results here |
| `PHONE_AGENT_ENABLED` | `true` | Calls |
| `CALL_ALLOWLIST` | Numbers in `+91` format, with commas between | Calls. Empty means nobody |

This prints a random secret:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

You do not need to set up a webhook in the Sarvam dashboard. The app sends its own address with each call.

## 8. Test in the dashboard

Open the test agent panel and talk to the agent. Check each of these.

1. It says in the first sentence that it is an AI calling for Kavin, and that the call is recorded.
2. Say no to the recording. It thanks you and ends.
3. Tell a short story, then agree to share it. `share_consent` is `true`.
4. Tell a story, then refuse to share it. `share_consent` is `false`.
5. Say that you feel dizzy and unwell. It stops asking, tells you to call family or 112, and `needs_family_call` is `true`.
6. Start to read out an OTP. It stops you.

## 9. Test the browser demo

1. Run `npm run dev` and open `http://localhost:3000/demo/call`.
2. Press "Start the demo call" and allow the microphone.
3. Talk to the agent. The transcript appears as you speak. Try Mute and "End the call".

The demo uses invented names, adds nothing to any family and costs call minutes. One address can start it 5 times a day, and everyone together 100 times.

## 10. Call your own phone

1. Deploy the app to Vercel with every setting above. `APP_URL` must be that deployment's address. Make sure the address is reachable without a Vercel sign in.
2. Set `CALL_ALLOWLIST` to your own number and nothing else.
3. In the app, start a family, then add a second person with your number and say that they agreed to be called.
4. Between 9 in the morning and 8 at night, India time, ask the app to call that person.
5. Answer, tell a story and agree to share it. A note marked as a phone note appears a little after you hang up.

If the call stays on "ringing", the result has not arrived or could not be saved. Look in the Vercel logs for `/api/webhooks/sarvam`. A 401 means the secret changed after the call was placed. A 500 means the work failed, and the log line above it says why.

## The rules the app keeps

1. A person is only called if they agreed, their number is on the list, and it is between 9:00 and 20:00 in India.
2. One person gets at most one call in 20 hours, and one family can ask 5 times a day.
3. The app never tries a call again by itself. When it cannot tell whether the phone rang, it waits the full 20 hours.
4. Without a clear yes to sharing, no words from the call are saved and no note is made.
5. When someone needs their family, the app shows an alert and makes no note.
6. The app keeps words only, never the recording of the call, so a phone note is never shown as a real voice. Sarvam keeps its own record of the call in your dashboard.
