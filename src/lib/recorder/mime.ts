/**
 * Which format to record in, best first. A recording has to play on every phone in the
 * family: AAC in MP4 plays everywhere, while WebM does not play on older iPhones.
 */
const PREFERRED_TYPES = [
  "audio/mp4;codecs=mp4a.40.2",
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/mp4",
  "audio/ogg;codecs=opus",
] as const;

/** Returns undefined when none is supported, which lets the browser choose its own. */
export function pickMimeType(isSupported: (type: string) => boolean): string | undefined {
  return PREFERRED_TYPES.find((type) => isSupported(type));
}
