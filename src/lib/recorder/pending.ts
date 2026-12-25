/**
 * Keeps the latest finished recording on this phone until it has been uploaded, so a failed
 * upload or a page reload does not lose it.
 */
export type PendingRecording = { blob: Blob; mimeType: string; durationMs: number };

/** The audio is stored as bytes: some Safari versions cannot store a Blob. */
type Stored = { bytes: ArrayBuffer; mimeType: string; durationMs: number };

const DB_NAME = "ghar-fm";
const STORE = "pending";
const KEY = "note";

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, mode);
      const request = action(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

/**
 * What this page last did, which is newer than anything on disk if a write failed. It is
 * also all there is where IndexedDB does not work, such as some private modes.
 * Undefined means this page has not saved or cleared anything yet.
 */
let memory: PendingRecording | null | undefined;

/** Writes go to disk in the order they were asked for, so a slow one cannot undo a later one. */
let writes: Promise<unknown> = Promise.resolve();

function write(change: () => Promise<unknown>): Promise<void> {
  const done = writes.then(change).then(
    () => {},
    () => {}, // Memory has it, which covers a failed upload though not a reload.
  );
  writes = done;
  return done;
}

export async function savePending(recording: PendingRecording): Promise<void> {
  const { blob, mimeType, durationMs } = recording;
  memory = { blob, mimeType, durationMs };
  await write(async () => {
    const stored: Stored = { bytes: await blob.arrayBuffer(), mimeType, durationMs };
    await run("readwrite", (store) => store.put(stored, KEY));
  });
}

export async function loadPending(): Promise<PendingRecording | null> {
  if (memory !== undefined) return memory;
  try {
    const stored = await run<Stored | undefined>("readonly", (store) => store.get(KEY));
    if (!stored) return null;
    const { bytes, mimeType, durationMs } = stored;
    return { blob: new Blob([bytes], { type: mimeType }), mimeType, durationMs };
  } catch {
    return null;
  }
}

export async function clearPending(): Promise<void> {
  memory = null;
  await write(() => run("readwrite", (store) => store.delete(KEY)));
}
