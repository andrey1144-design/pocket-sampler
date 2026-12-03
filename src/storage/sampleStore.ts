// Saves the audio files assigned to pads in IndexedDB, so they survive closing the app.

const DB_NAME = 'pocket-sampler';
const STORE = 'pads';
const VERSION = 1;

export interface StoredPad {
  index: number;
  name: string;
  data: ArrayBuffer; // original file bytes
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'index' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = op(tx.objectStore(STORE));
    tx.oncomplete = () => {
      db.close();
      resolve(req.result);
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function savePad(pad: StoredPad): Promise<void> {
  await run('readwrite', (s) => s.put(pad));
}

export async function deletePad(index: number): Promise<void> {
  await run('readwrite', (s) => s.delete(index));
}

export function loadAllPads(): Promise<StoredPad[]> {
  return run<StoredPad[]>('readonly', (s) => s.getAll());
}

/** Ask Safari not to wipe our data when it is short on space. Safe to ignore if refused. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage && navigator.storage.persist) {
      return await navigator.storage.persist();
    }
  } catch {
    /* ignore */
  }
  return false;
}
