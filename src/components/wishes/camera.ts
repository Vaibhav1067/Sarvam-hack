/** How a video wish is recorded, and what to say when the camera will not work. */

export const CAMERA: MediaStreamConstraints = {
  video: { facingMode: "user", width: { ideal: 480 }, height: { ideal: 480 } },
  audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
};

/** About 1.6 MB for 15 seconds, well under what the server takes. */
export const BITS = { videoBitsPerSecond: 800_000, audioBitsPerSecond: 64_000 };
/** The same limit as POST /api/wishes. */
export const MAX_BYTES = 4_000_000;

/** MP4 first, because every phone in the family can play it. Safari records nothing else. */
const TYPES = [
  "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
  "video/webm;codecs=vp8,opus",
  "video/webm;codecs=vp9,opus",
  "video/webm",
  "video/mp4",
];

export const pickVideoType = (isSupported: (type: string) => boolean): string | undefined =>
  TYPES.find(isSupported);

export const canRecord = (): boolean =>
  typeof MediaRecorder !== "undefined" && Boolean(navigator.mediaDevices?.getUserMedia);

export const CANNOT_RECORD = "This browser cannot record video. Try Chrome or Safari on your phone.";

export function cameraProblem(cause: unknown): string {
  const name = cause instanceof DOMException ? cause.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Please allow the camera and microphone for this page in your browser, then try again.";
  }
  if (name === "NotFoundError") return "We found no camera or microphone on this device.";
  if (name === "NotReadableError") return "Another app may be using the camera. Close it, then try again.";
  return "The camera did not start. Please try again.";
}
