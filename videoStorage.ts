const DB_NAME = "dropframe-video-library";
const STORE_NAME = "videos";

export type StoredVideo = {
  id: string;
  file: File;
  savedAt: number;
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("savedAt", "savedAt");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Could not open local video storage."));
  });
}

export async function saveVideo(file: File): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ id: crypto.randomUUID(), file, savedAt: Date.now() } satisfies StoredVideo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Could not save this video."));
    tx.onabort = () => reject(tx.error ?? new Error("Saving this video was interrupted."));
  });
  db.close();
}

export async function getLatestVideo(): Promise<File | null> {
  const db = await openDatabase();
  const result = await new Promise<StoredVideo | undefined>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).index("savedAt").openCursor(null, "prev");
    request.onsuccess = () => resolve(request.result?.value as StoredVideo | undefined);
    request.onerror = () => reject(request.error ?? new Error("Could not read local video storage."));
  });
  db.close();
  return result?.file ?? null;
}
