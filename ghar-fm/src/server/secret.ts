import { Refused } from "./sarvam";

/**
 * What the server signs with: Cowork keys and video tickets. With a secret of its own, the Sarvam key can be replaced
 * without locking a family out. Without one, the Sarvam key is used.
 */
export function secret(): string {
  const own = process.env.APP_SECRET?.trim() || process.env.SARVAM_API_KEY?.trim();
  if (!own) throw new Refused("The server has no Sarvam key yet.", 503);
  return own;
}
