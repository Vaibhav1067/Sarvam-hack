import "server-only";

/** Reads a required setting. The error names the variable and never shows a value. */
export function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is not set. See .env.example.`);
  return value;
}

/** Estimated credits the whole app may use in one day. Low on purpose when not set. */
export function dailyCreditLimit(): number {
  const value = Number(process.env.DAILY_CREDIT_LIMIT);
  return Number.isFinite(value) && value > 0 ? value : 50;
}
