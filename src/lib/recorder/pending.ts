/**
 * Temporary stand-in. It keeps the unsent recording in memory only, so it does not survive
 * a reload. The real storage replaces this file.
 */
type Pending = { blob: Blob; mimeType: string; durationMs: number };

let pending: Pending | null = null;

export async function savePending(recording: Pending): Promise<void> {
  pending = { blob: recording.blob, mimeType: recording.mimeType, durationMs: recording.durationMs };
}

export async function loadPending(): Promise<Pending | null> {
  return pending;
}

export async function clearPending(): Promise<void> {
  pending = null;
}
