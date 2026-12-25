export type ImageType = { contentType: string; extension: string };

/** The real type of a photo, read from its first bytes. A file name can lie. */
export function detectImage(bytes: Uint8Array): ImageType | null {
  const start = String.fromCharCode(...bytes.subarray(0, 12));
  if (start.startsWith("\xff\xd8\xff")) return { contentType: "image/jpeg", extension: "jpg" };
  if (start.startsWith("\x89PNG\r\n\x1a\n")) return { contentType: "image/png", extension: "png" };
  if (start.startsWith("RIFF") && start.slice(8) === "WEBP") return { contentType: "image/webp", extension: "webp" };
  return null;
}
