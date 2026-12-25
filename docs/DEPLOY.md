# Put Ghar FM online

This takes about 20 minutes. You need three free accounts: [Sarvam](https://dashboard.sarvam.ai), [Supabase](https://supabase.com) and [Vercel](https://vercel.com). Type every secret yourself. Never paste one into a chat, a commit or a screenshot.

## 1. Try it on your computer

You need Node.js 22 or newer.

```powershell
npm install
```

```powershell
npm run dev:offline
```

Open http://localhost:3000. Offline mode needs no accounts and spends nothing. Voices are tones and translations are only marked, so use it to check the screens, not the quality.

## 2. Supabase

1. Create a project. Choose the region **South Asia (Mumbai)**, because it is closest to the family and to Sarvam.
2. Open **SQL Editor**. Paste and run each file in `supabase/migrations`, in the order of their numbers. Run every file once.
3. Open **Storage**. You should see a bucket called `ghar-audio`. It must be **private**.
4. Open **Table Editor**. Every table should show that Row Level Security is on. There are no policies on purpose: only our server can read the data.
5. Open **Project Settings**, then **API Keys**. You need the project URL and a **secret** key (it is called `service_role` in older projects). The publishable or `anon` key is not used.

## 3. Sarvam

1. Create an API key in the dashboard and look at how many credits you have.
2. Copy `.env.example` to `.env` and fill in `SARVAM_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SESSION_SECRET`. This prints a good session secret:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Check the key with one small real call:

   ```powershell
   npm run hello-sarvam
   ```

4. Make the audio of the public demo episode. It costs a few rupees of credits, once. Listen to it in the app before you commit `public/demo`.

   ```powershell
   npm run build-demo
   ```

## 4. Vercel

1. Choose **Add New**, then **Project**, and import the GitHub repository. Keep the settings that Vercel suggests.
2. Add these environment variables for **Production**:

   | Name | Value |
   |---|---|
   | `SARVAM_API_KEY` | Your Sarvam key |
   | `SUPABASE_URL` | From Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | The secret key from Supabase |
   | `SESSION_SECRET` | At least 32 random characters. Use a new one, not the one on your computer |
   | `APP_URL` | The public address, such as `https://your-app.vercel.app`, without a slash at the end |
   | `DAILY_CREDIT_LIMIT` | The most credits the whole app may use in a day, such as `100` |
   | `PHONE_AGENT_ENABLED` | `false` until [the phone agent](VOICE_AGENT.md) works |

3. Deploy. If the address differs from `APP_URL`, correct it and deploy again. Vercel only uses new values after a new deployment.

`vercel.json` runs the server code in Mumbai, close to the database.

## 5. Check it

1. Open `/api/health`. Everything under `checks` should be `true`. It shows only yes or no, never a value.
2. Open the home page in a private window and tap **Try a demo episode**. You should hear it within 15 seconds, without signing up.
3. Start a family, open the invite link on a second phone, record a note on each and make an episode.
4. Continue with [the test plan](TEST_PLAN.md).

## When something is wrong

| What you see | What to do |
|---|---|
| `"database": false` | Check `SUPABASE_URL` and the key, and that every migration was run |
| `"session": false` | `SESSION_SECRET` is missing or shorter than 32 characters |
| "Ghar FM is not set up correctly yet" | Sarvam refused the key. Make a new one and update it in Vercel |
| "Ghar FM has done all it can for today" | `DAILY_CREDIT_LIMIT` was reached, or the Sarvam account has no credits left |
| The microphone does not open | The page must use `https`. Phones block recording on plain `http` |
