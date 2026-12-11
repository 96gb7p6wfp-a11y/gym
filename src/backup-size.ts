// The usual limit is measured in UTF-8. A valid older installation can also
// fit 5 Mi UTF-16 code units in Web Storage while its Chinese text uses more
// than 10 MiB on disk. Allow that bounded representation plus the v1 envelope.
export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
const MAX_STORAGE_BACKUP_UNITS = 5 * 1024 * 1024 + 128;
// One UTF-16 unit encodes at most three UTF-8 bytes (a pair takes four).
const MAX_CONTENT_BYTES = 3 * MAX_STORAGE_BACKUP_UNITS;
const FILE_CHUNK_BYTES = 128 * 1024;
const sizeError = () => new Error('This backup exceeds both the 10 MiB compact JSON limit and the allowance for multi-byte text stored by the app. Keep the original file for recovery.');
const invalidJson = () => new Error('This file is not valid JSON. Choose a Setline backup.');
const incompleteFile = () => new Error('The backup file could not be read completely. Select the original file and retry.');

function checkContentBudget(bytes: number, units: number) {
  if (bytes > MAX_BACKUP_BYTES && units > MAX_STORAGE_BACKUP_UNITS) throw sizeError();
}

function isWhitespace(c: number) {
  return c === 32 || c === 9 || c === 10 || c === 13;
}
function isDelimiter(c: number) {
  return c === 123 || c === 125 || c === 91 || c === 93 || c === 58 || c === 44;
}

/** Already-materialized JSON is parsed verbatim by the caller. Count its
 * non-formatting UTF-8 bytes without allocating an encoded copy. */
export function checkBackupSize(text: string): void {
  if (text.length <= MAX_STORAGE_BACKUP_UNITS) return;
  let bytes = 0, units = 0;
  let quoted = false, escaped = false;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (!quoted && isWhitespace(c)) continue;
    const low = c >= 0xd800 && c <= 0xdbff ? text.charCodeAt(i + 1) : 0;
    units++;
    if (low >= 0xdc00 && low <= 0xdfff) { bytes += 4; units++; i++; }
    else bytes += c < 0x80 ? 1 : c < 0x800 ? 2 : 3;
    checkContentBudget(bytes, units);
    if (escaped) escaped = false;
    else if (quoted && c === 92) escaped = true;
    else if (c === 34) quoted = !quoted;
  }
  if (bytes === 0 && text.length > MAX_BACKUP_BYTES) throw invalidJson();
}

function decode(bytes: ArrayBuffer | Uint8Array, keepBOM = false): string {
  try { return new TextDecoder('utf-8', { fatal: true, ignoreBOM: keepBOM }).decode(bytes); }
  catch { throw new Error('The backup contains invalid UTF-8. Choose the original Setline JSON file.'); }
}

/** Ignore formatting in large legacy files while holding at most one file
 * slice and one bounded payload buffer. Scan UTF-8 bytes: quote, escape and
 * JSON whitespace are all single-byte ASCII. Multi-byte strings are decoded
 * once after assembly, even when a character spans two file slices. */
export async function readBackupFile(file: Pick<Blob, 'size' | 'arrayBuffer' | 'slice'>): Promise<string> {
  if (file.size <= MAX_BACKUP_BYTES) {
    const bytes = await file.arrayBuffer();
    if (bytes.byteLength !== file.size) throw incompleteFile();
    return decode(bytes);
  }
  const content = new Uint8Array(Math.min(file.size, MAX_CONTENT_BYTES));
  let length = 0, units = 0;
  let quoted = false, escaped = false, gap = false;
  for (let offset = 0; offset < file.size; offset += FILE_CHUNK_BYTES) {
    const end = Math.min(file.size, offset + FILE_CHUNK_BYTES);
    const bytes = new Uint8Array(await file.slice(offset, end).arrayBuffer());
    if (bytes.length !== end - offset) throw incompleteFile();
    // TextDecoder accepts a BOM only if it is at the very start of the input.
    const start = offset === 0 && bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 3 : 0;
    for (let i = start; i < bytes.length; i++) {
      const c = bytes[i];
      if (!quoted && isWhitespace(c)) { gap = true; continue; }
      // Legal inter-token whitespace touches a structural delimiter or an edge.
      // Reject "1 2" and "tr ue" instead of joining them into another value.
      if (gap && length > 0 && !isDelimiter(content[length - 1]) && !isDelimiter(c)) throw invalidJson();
      gap = false;
      if (length === content.length) throw sizeError();
      // A leading byte starts one UTF-16 unit, or two for a four-byte scalar.
      // Continuations can cross slices. Fatal decoding below checks validity.
      if ((c & 0xc0) !== 0x80) units += c >= 0xf0 ? 2 : 1;
      checkContentBudget(length + 1, units);
      content[length++] = c;
      if (escaped) escaped = false;
      else if (quoted && c === 92) escaped = true;
      else if (c === 34) quoted = !quoted;
    }
  }
  if (length === 0) throw invalidJson();
  return decode(content.subarray(0, length), true);
}
