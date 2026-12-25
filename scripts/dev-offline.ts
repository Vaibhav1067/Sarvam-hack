/**
 * npm run dev:offline
 *
 * Runs the app with a database in memory and a fake Sarvam, so that it needs no accounts,
 * no internet and no credits. Generated voices are tones, and translations are the same
 * text with a language mark. Everything is forgotten when it stops.
 * Extra arguments go to Next.js: npm run dev:offline -- -p 3100
 */
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { createDatabase } from "./offline/database";
import { createFakeSarvam } from "./offline/fake-sarvam";
import { createFakeSupabase } from "./offline/fake-supabase";
import { addSampleFamily, SAMPLE_CODE } from "./offline/sample-family";
import { serve } from "./offline/serve";

/** Real calls take time. Without a pause, loading states would never be seen. */
const SARVAM_DELAY_MS = 700;

async function main() {
  const args = process.argv.slice(2);
  const flag = args.findIndex((a) => a === "-p" || a === "--port");
  const port = flag >= 0 ? args[flag + 1] : "3000";

  const database = await createDatabase();
  const supabase = createFakeSupabase(database);
  await addSampleFamily(database, supabase);
  const sarvam = createFakeSarvam();

  const [storage, speech] = await Promise.all([
    serve(supabase.handle, 0),
    serve(async (request) => {
      await new Promise((resolve) => setTimeout(resolve, SARVAM_DELAY_MS));
      return sarvam.handle(request);
    }, 0),
  ]);

  console.log(`Offline mode. Nothing here is real and nothing is spent.\nJoin the sample family with the code ${SAMPLE_CODE}\n`);
  const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", ...args], {
    stdio: "inherit",
    env: {
      ...process.env,
      // These win over .env, so a real key is never used here.
      SUPABASE_URL: storage.url,
      SUPABASE_SERVICE_ROLE_KEY: "offline",
      SARVAM_BASE_URL: speech.url,
      SARVAM_API_KEY: "offline",
      SESSION_SECRET: randomBytes(32).toString("hex"),
      APP_URL: `http://localhost:${port}`,
      DAILY_CREDIT_LIMIT: "1000",
      PHONE_AGENT_ENABLED: "false",
      VIDEO_WISHES_ENABLED: "true",
      // Stand-ins that only the fake dubbing service ever sees.
      DUB_VOICE_FEMALE: "offline-female",
      DUB_VOICE_MALE: "offline-male",
      NEXT_PUBLIC_USE_MOCKS: "false",
    },
  });
  const stop = () => { next.kill(); storage.close(); speech.close(); };
  process.on("SIGINT", stop).on("SIGTERM", stop);
  next.on("exit", (code) => { stop(); process.exit(code ?? 0); });
}

main().catch((error) => { console.error(error); process.exit(1); });
