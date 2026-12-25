export type AudioType = { contentType: string; extension: string };

/** The real type of an audio file, read from its first bytes. A file name can lie. */
export function detectAudio(bytes: Uint8Array): AudioType | null {
  const text = (start: number, length: number) =>
    String.fromCharCode(...bytes.subarray(start, start + length));

  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return { contentType: "audio/webm", extension: "webm" };
  }
  if (text(4, 4) === "ftyp") return { contentType: "audio/mp4", extension: "m4a" };
  if (text(0, 4) === "OggS") return { contentType: "audio/ogg", extension: "ogg" };
  if (text(0, 4) === "RIFF" && text(8, 4) === "WAVE") return { contentType: "audio/wav", extension: "wav" };
  if (text(0, 3) === "ID3" || (bytes[0] === 0xff && ((bytes[1] ?? 0) & 0xe0) === 0xe0)) {
    return { contentType: "audio/mpeg", extension: "mp3" };
  }
  return null;
}

/** The length of a WAV file in milliseconds. Other types do not say it reliably. */
export function wavDurationMs(bytes: Uint8Array): number {
  const bytesPerSecond = new DataView(bytes.buffer, bytes.byteOffset).getUint32(28, true);
  return bytesPerSecond > 0 ? ((bytes.byteLength - 44) / bytesPerSecond) * 1_000 : 0;
}
