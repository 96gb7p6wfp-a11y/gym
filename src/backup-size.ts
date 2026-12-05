// The record payload keeps its existing 10 MiB budget. Older version-one
// exports add two-space indentation: a 2,000-workout fixture is ~21 MiB on
// disk but under 9 MiB compact. Bound the raw file *before* reading it too.
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
const MAX_FORMATTED_FILE_BYTES = 24 * 1024 * 1024;
const sizeError = () => new Error('Choose a backup smaller than 10 MB of compact JSON. Keep the original file for recovery.');
const fileError = () => new Error('This backup exceeds the 24 MiB file limit, including formatting. Keep the original file for recovery.');

/** Count UTF-8 bytes without allocating an encoded copy of a multi-MiB string.
 * On import, only the four JSON whitespace characters outside strings are
 * formatting. JSON.parse still receives the original input, so broken tokens
 * separated by spaces can never be joined into a valid value. */
export function checkBackupSize(text: string): void {
  if (text.length > MAX_FORMATTED_FILE_BYTES) throw fileError();
  if (text.length <= Math.floor(MAX_BACKUP_BYTES / 3)) return;

  let total = 0, content = 0;
  let quoted = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    const low = c >= 0xd800 && c <= 0xdbff ? text.charCodeAt(i + 1) : 0;
    let width: number;
    if (low >= 0xdc00 && low <= 0xdfff) { width = 4; i++; }
    else width = c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    total += width;
    if (total > MAX_FORMATTED_FILE_BYTES) throw fileError();
    if (!quoted && (c === 32 || c === 9 || c === 10 || c === 13)) continue;
    content += width;
    if (content > MAX_BACKUP_BYTES) throw sizeError();
    if (escaped) escaped = false;
    else if (quoted && c === 92) escaped = true;
    else if (c === 34) quoted = !quoted;
  }
  if (content === 0 && total > MAX_BACKUP_BYTES) throw sizeError();
}

export async function readBackupFile(file: Pick<Blob, 'size' | 'arrayBuffer'>): Promise<string> {
  if (file.size > MAX_FORMATTED_FILE_BYTES) throw fileError();
  const bytes = await file.arrayBuffer();
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { throw new Error('The backup contains invalid UTF-8. Choose the original Setline JSON file.'); }
}
