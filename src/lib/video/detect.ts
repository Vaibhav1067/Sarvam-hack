export type VideoType = { contentType: "video/webm" | "video/mp4"; extension: "webm" | "mp4" };

/** The real type of a video file, read from its first bytes. A file name can lie. */
export function detectVideo(bytes: Uint8Array): VideoType | null {
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return { contentType: "video/webm", extension: "webm" };
  }
  if (String.fromCharCode(...bytes.subarray(4, 8)) === "ftyp") return { contentType: "video/mp4", extension: "mp4" };
  return null;
}

/**
 * How long the file itself says it is, or null when it does not say. Dubbing is paid by the
 * second, so this catches a video that is longer than the browser claimed.
 */
export function videoDurationMs(bytes: Uint8Array): number | null {
  const type = detectVideo(bytes);
  if (!type) return null;
  return type.extension === "webm" ? webmDurationMs(bytes) : mp4DurationMs(bytes);
}

/** The movie header holds the units per second and the length in them. It is 0 when unknown. */
function mp4DurationMs(bytes: Uint8Array): number | null {
  const file = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const at = file.indexOf("mvhd");
  if (at < 0) return null;
  const isLong = file[at + 4] === 1;
  const scaleAt = at + (isLong ? 24 : 16);
  if (scaleAt + (isLong ? 12 : 8) > file.length) return null;
  const scale = file.readUInt32BE(scaleAt);
  const length = isLong ? Number(file.readBigUInt64BE(scaleAt + 4)) : file.readUInt32BE(scaleAt + 4);
  return scale > 0 && length > 0 ? (length / scale) * 1_000 : null;
}

/** Elements that only hold other elements: Segment, Info, Cluster and BlockGroup. */
const WEBM_PARENTS = new Set([0x18538067, 0x1549a966, 0x1f43b675, 0xa0]);
const TIMESTAMP_SCALE = 0x2ad7b1;
const CLUSTER_TIME = 0xe7;
const BLOCKS = new Set([0xa1, 0xa3]);

/** Browsers write WebM as it is recorded, without a total length, so the last frame says it. */
function webmDurationMs(bytes: Uint8Array): number | null {
  let at = 0;

  /** A number whose first byte says how many bytes it has. Ids keep that mark, sizes do not. */
  function read(isId: boolean): { value: number; isOpen: boolean } | null {
    const first = bytes[at];
    if (!first) return null;
    const length = Math.clz32(first) - 23;
    if (at + length > bytes.length) return null;
    let value = isId ? first : first & (0xff >> length);
    for (let i = 1; i < length; i++) value = value * 256 + bytes[at + i]!;
    at += length;
    return { value, isOpen: !isId && value === 2 ** (7 * length) - 1 };
  }

  const uint = (end: number) => bytes.subarray(at, end).reduce((sum, byte) => sum * 256 + byte, 0);

  let scale = 1_000_000; // nanoseconds in one unit of time
  let cluster = 0;
  let last: number | null = null;
  while (at < bytes.length) {
    const id = read(true);
    const size = id && read(false);
    if (!id || !size) break;
    if (WEBM_PARENTS.has(id.value)) continue;
    if (size.isOpen) break;
    const end = at + size.value;
    if (id.value === TIMESTAMP_SCALE) scale = uint(end);
    if (id.value === CLUSTER_TIME) cluster = uint(end);
    if (BLOCKS.has(id.value) && read(false) && at + 2 <= bytes.length) {
      const offset = ((bytes[at]! << 24) | (bytes[at + 1]! << 16)) >> 16;
      last = Math.max(last ?? 0, cluster + offset);
    }
    at = end;
  }
  return last === null ? null : (last * scale) / 1_000_000;
}
