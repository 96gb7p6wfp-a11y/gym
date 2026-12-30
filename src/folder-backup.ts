import { exportBackup } from './storage.ts';

// The directory grant lives only in this tab. Never store a path or request
// permissions from a workout callback. Each copy is a distinct recovery point.
type Picker = () => Promise<FileSystemDirectoryHandle>;
let directory: FileSystemDirectoryHandle | undefined;
export const currentFolder = () => directory?.name;
export function disconnectFolder() { directory = undefined; }
export function folderPicker(): Picker | undefined {
  const api = window as Window & { showDirectoryPicker?: (options: { mode: 'readwrite' }) => Promise<FileSystemDirectoryHandle> };
  return api.showDirectoryPicker && (() => api.showDirectoryPicker!({ mode: 'readwrite' }));
}
export async function writeVerifiedCopy(folder: FileSystemDirectoryHandle, data: string) {
  const name = 'Setline-' + new Date().toISOString().replaceAll(':', '-') + '-' + crypto.randomUUID() + '.json';
  const file = await folder.getFileHandle(name, { create: true });
  const stream = await file.createWritable();
  await stream.write(data);
  await stream.close();
  if (await (await file.getFile()).text() !== data) throw new Error('The saved copy did not match. Export a backup manually.');
}
export async function enableFolder(folder: FileSystemDirectoryHandle) {
  await writeVerifiedCopy(folder, exportBackup());
  directory = folder;
}
export async function backupAfterWorkout() {
  const folder = directory;
  if (!folder) return false;
  try { await writeVerifiedCopy(folder, exportBackup()); return true; }
  catch (error) {
    if (folder === directory) disconnectFolder();
    throw error;
  }
}
