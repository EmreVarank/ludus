export interface Clip {
  file: Blob;
  start: number;
}
const local = new Map<string, Clip>();
let db: Promise<IDBDatabase>;
function connect() {
  return (db ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('ludus-sahneler', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('intro');
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(Error('Veri tabanı meşgul.'));
    req.onsuccess = () => resolve(req.result);
  }));
}
async function transaction(id: string, value?: Clip | null): Promise<Clip | undefined> {
  const conn = await connect();
  return new Promise((resolve, reject) => {
    const tx = conn.transaction('intro', value === undefined ? 'readonly' : 'readwrite');
    const store = tx.objectStore('intro');
    const r = value === undefined ? store.get(id) : value === null ? store.delete(id) : store.put(value, id);
    tx.oncomplete = () => resolve(value === undefined ? r.result : undefined);
    tx.onabort = tx.onerror = () => reject(tx.error);
  });
}
export async function readClip(id: string) {
  if (local.has(id)) return local.get(id);
  try {
    return await transaction(id);
  } catch {
    return undefined;
  }
}
export async function writeClip(id: string, value: Clip | null) {
  try {
    await transaction(id, value);
    local.delete(id);
    return true;
  } catch {
    if (value) local.set(id, value);
    else local.delete(id);
    return false;
  }
}
export function bounds(duration: number, start: number) {
  const length = Math.min(3, duration);
  const from = Math.max(0, Math.min(start, duration - length));
  return { from, to: from + length };
}
