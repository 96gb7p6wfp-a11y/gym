import { test } from 'node:test';
import assert from 'node:assert/strict';
import { writeVerifiedCopy } from '../src/folder-backup.ts';

test('folder copies use fresh files, verify persisted bytes, and reject failed or incomplete copies', async () => {
  const names = new Set<string>();
  let persisted = '';
  let truncate = false;
  const folder = { async getFileHandle(name: string) {
    names.add(name);
    return {
      async createWritable() { return { write: (data: string) => { persisted = data; }, close() {} }; },
      async getFile() { return { text: () => truncate ? persisted.slice(1) : persisted }; }
    };
  }} as unknown as FileSystemDirectoryHandle;
  await writeVerifiedCopy(folder,'test');
  await writeVerifiedCopy(folder,'test');
  assert.equal(names.size,2);
  truncate = true;
  await assert.rejects(writeVerifiedCopy(folder,'test'), /did not match/);
});
