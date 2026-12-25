/** The smallest files that look like a browser's video recording. No picture, no sound. */

/** One EBML element. A size that is not given means "until the next one", as browsers write it. */
function element(id: number[], body: number[], isOpen = false): number[] {
  const size = isOpen ? [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff] : [0x10, 0, body.length >> 8, body.length & 0xff];
  return [...id, ...size, ...body];
}

const uint = (value: number) => [(value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff];

/** A WebM file with no written duration and one frame at the very end, `ms` in. */
export function webm(ms = 3_000): Uint8Array<ArrayBuffer> {
  const info = element([0x15, 0x49, 0xa9, 0x66], element([0x2a, 0xd7, 0xb1], uint(1_000_000)));
  const cluster = element([0x1f, 0x43, 0xb6, 0x75], [
    ...element([0xe7], uint(ms)),
    ...element([0xa3], [0x81, 0, 0, 0x80, 1, 2, 3]),
  ], true);
  return new Uint8Array([
    ...element([0x1a, 0x45, 0xdf, 0xa3], [0, 0]),
    ...element([0x18, 0x53, 0x80, 0x67], [...info, ...cluster], true),
  ]);
}

/** An MP4 file whose movie header says how long it is. */
export function mp4(ms = 3_000): Uint8Array<ArrayBuffer> {
  const text = (value: string) => [...value].map((letter) => letter.charCodeAt(0));
  const box = (name: string, body: number[]) => [...uint(body.length + 8), ...text(name), ...body];
  const header = box("mvhd", [...uint(0), ...uint(0), ...uint(0), ...uint(1_000), ...uint(ms), ...uint(0)]);
  return new Uint8Array([...box("ftyp", [...text("isom"), ...uint(0)]), ...box("moov", header)]);
}
