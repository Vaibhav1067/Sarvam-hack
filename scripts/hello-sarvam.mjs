// One real chat call, to prove that the Sarvam key works. Run it with: npm run hello-sarvam
import { SarvamAIClient } from "sarvamai";

const apiSubscriptionKey = process.env.SARVAM_API_KEY?.trim();
if (!apiSubscriptionKey) {
  console.error("SARVAM_API_KEY is empty. Paste your key into .env, then run this again.");
  process.exit(1);
}

const client = new SarvamAIClient({ apiSubscriptionKey });
try {
  // V2 is the endpoint Sarvam recommends for new code.
  const response = await client.chat.completionsV2({
    model: "sarvam-105b-conversations",
    messages: [{ role: "user", content: "Say hello to an Indian family in Hindi, in one warm sentence." }],
    max_tokens: 200,
    stream: false,
  });
  console.log(response.choices[0].message.content);
} catch (error) {
  // Print the status only. The request holds the key.
  const reasons = { 402: "The account has no credits.", 403: "Sarvam refused the key.", 429: "Too many requests. Wait a minute." };
  console.error(`Sarvam did not answer. ${reasons[error.statusCode] ?? `Status ${error.statusCode ?? "unknown"}.`}`);
  process.exit(1);
}
