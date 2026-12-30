import { scoped } from './pilot.ts';
import { exportBackup, previewBackup } from './storage.ts';

// Separate from localStorage so a full or damaged primary store can still be
// inspected. Browser data eviction can remove BOTH copies.
const name = scoped('setline.recovery-points.v1');
const store = 'workouts';
export type RecoveryPoint = { id: number; time: string; count: number };
type Saved = RecoveryPoint & { text: string };
async function transaction<T>(mode: IDBTransactionMode, work: (table: IDBObjectStore, result: (value: T) => void) => void) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open(name,1);
    open.onupgradeneeded = () => open.result.createObjectStore(store,{keyPath:'id',autoIncrement:true});
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  try {
    return await new Promise<T>((resolve,reject) => {
      const tx = db.transaction(store, mode);
      let result: T;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error ?? Error('Recovery point could not be verified.'));
      work(tx.objectStore(store), value => { result = value; });
    });
  } finally { db.close(); }
}

export async function keepRecoveryPoint() {
  const text = exportBackup();
  const summary = previewBackup(text);
  await transaction<void>('readwrite', table => {
    const added = table.add({ time: summary.exportedAt, count: summary.workouts, text });
    added.onsuccess = () => {
      const read = table.get(added.result);
      read.onsuccess = () => {
        if (read.result?.text !== text) { table.transaction.abort(); return; }
        const keys = table.getAllKeys();
        keys.onsuccess = () => keys.result.slice(0,-3).forEach(key => table.delete(key));
      };
    };
  });
  window.dispatchEvent(new Event('setline:recovery'));
}
export function recoveryPoints() {
  return transaction<RecoveryPoint[]>('readonly', (table, result) => {
    const rows = table.getAll();
    rows.onsuccess = () => result(rows.result.reverse().map(({id,time,count}:Saved) => ({id,time,count})));
  });
}
export async function readRecoveryPoint(id: number) {
  const text = await transaction<string | undefined>('readonly', (table, result) => {
    const row = table.get(id);
    row.onsuccess = () => result(row.result?.text);
  });
  if (!text) throw Error('This recovery point is no longer available.');
  previewBackup(text);
  return text;
}
export function clearRecoveryPoints() {
  return transaction<void>('readwrite', table => { table.clear(); });
}
