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

export async function savePending({ blob, mimeType, durationMs }: PendingRecording): Promise<void> {
  const stored: Stored = { bytes: await blob.arrayBuffer(), mimeType, durationMs };
  await run("readwrite", (store) => store.put(stored, KEY));
}

export async function loadPending(): Promise<PendingRecording | null> {
  const stored = await run<Stored | undefined>("readonly", (store) => store.get(KEY));
  if (!stored) return null;
  const { bytes, mimeType, durationMs } = stored;
  return { blob: new Blob([bytes], { type: mimeType }), mimeType, durationMs };
}

export async function clearPending(): Promise<void> {
  await run("readwrite", (store) => store.delete(KEY));
}
