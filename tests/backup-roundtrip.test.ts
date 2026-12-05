import assert from 'node:assert/strict';
import test from 'node:test';
import { checkBackupSize, MAX_BACKUP_BYTES, readBackupFile } from '../src/backup-size.ts';
import { createLocalClient, PRE_RESTORE_KEY, previewBackup, STORAGE_KEY } from '../src/storage.ts';
import { performanceFixture } from './v16-performance-fixture.ts';

function storage(initial?: string) {
  const values = new Map<string, string>(initial ? [[STORAGE_KEY, initial]] : []);
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

for (const count of [40, 500, 1000, 2000]) {
  test(`official backup of ${count} workouts restores every record on a fresh client`, () => {
    const { state } = performanceFixture(count * 20, new Date('2026-11-17T10:00:00Z'));
    const raw = JSON.stringify(state);
    const source = storage(raw);
    const backup = createLocalClient(source).exportBackup();
    const exported = JSON.parse(backup);
    assert.deepEqual(exported.data, JSON.parse(raw));
    assert.ok(Buffer.byteLength(backup) <= MAX_BACKUP_BYTES);
    const destination = storage();
    createLocalClient(destination).importBackup(backup);
    const fresh = createLocalClient(destination);
    assert.deepEqual(JSON.parse(fresh.exportBackup()).data, exported.data);
    assert.equal(source.getItem(STORAGE_KEY), raw);

    if (count >= 1000) {
      // The exact indent style used by earlier v1 exports, including the case
      // in which that application wrote a file too large for its own importer.
      const legacy = JSON.stringify(exported, null, 2);
      assert.ok(Buffer.byteLength(legacy) > MAX_BACKUP_BYTES);
      assert.equal(previewBackup(legacy).workouts, count + 1);
      const older = storage();
      createLocalClient(older).importBackup(legacy);
      assert.deepEqual(JSON.parse(createLocalClient(older).exportBackup()).data, exported.data);
    }
  });
}

test('official export at the exact byte budget is restorable; one byte more preserves primary and recovery bytes', () => {
  const { state } = performanceFixture(40000, new Date('2026-11-17T10:00:00Z'));
  const envelopeBytes = Buffer.byteLength(JSON.stringify({
    app: 'Setline', version: 1, exportedAt: new Date().toISOString(), data: state,
  }));
  let remaining = MAX_BACKUP_BYTES - envelopeBytes;
  assert.ok(remaining > 0);
  for (const { session } of state.sessions) {
    // Whitespace in a saved note is user data; it counts toward the limit.
    const extra = Math.min(remaining, 1999 - session.notes.length);
    session.notes += ' '.repeat(extra);
    remaining -= extra;
    if (!remaining) break;
  }
  assert.equal(remaining, 0);
  const primary = storage(JSON.stringify(state));
  const output = createLocalClient(primary).exportBackup();
  assert.equal(Buffer.byteLength(output), MAX_BACKUP_BYTES);
  const target = storage();
  createLocalClient(target).importBackup(output);
  assert.deepEqual(JSON.parse(createLocalClient(target).exportBackup()).data, JSON.parse(output).data);

  state.sessions[0].session.notes += 'x';
  const over = JSON.stringify(state);
  primary.setItem(STORAGE_KEY, over);
  primary.setItem(PRE_RESTORE_KEY, JSON.stringify({ savedAt: new Date().toISOString(), raw: over }));
  const client = createLocalClient(primary);
  assert.throws(() => client.exportBackup(), /10 MB/);
  assert.equal(primary.getItem(STORAGE_KEY), over);
  const copy = client.previousRestoreCopy();
  assert.equal(copy?.recovery, true);
  assert.equal(JSON.parse(copy!.text).raw, over);
});

test('UTF-8 budget counts multibyte text, escaped delimiters and whitespace inside quoted fields', () => {
  const encoded = JSON.stringify({ note: 'x"\\ spaced 🏐漢字\t' });
  const exact = encoded.replace('spaced', 'spaced' + ' '.repeat(MAX_BACKUP_BYTES - Buffer.byteLength(encoded)));
  assert.equal(Buffer.byteLength(exact), MAX_BACKUP_BYTES);
  assert.doesNotThrow(() => checkBackupSize('\n  ' + exact));
  assert.throws(() => checkBackupSize(exact.replace('spaced', 'spacedé')), /10 MB/);
});

test('invalid file encoding, corrupted formatted input and an interrupted read cannot replace either storage key', async () => {
  const source = storage();
  const client = createLocalClient(source);
  client.importBackup(client.exportBackup());
  client.importBackup(client.exportBackup());
  const before = [...source.values];
  const malformed = '{\n' + ' '.repeat(MAX_BACKUP_BYTES) + '"version": 1 2 }';
  assert.throws(() => client.importBackup(malformed), /not valid JSON/);
  await assert.rejects(readBackupFile(new File([new Uint8Array([0xc3, 0x28])], 'invalid.json')), /invalid UTF-8/);
  let reads = 0;
  const interrupted = { size: 20, arrayBuffer() { reads++; return Promise.reject(new Error('File read interrupted')); } };
  await assert.rejects(readBackupFile(interrupted), /interrupted/);
  const oversized = { ...interrupted, size: 24 * 1024 * 1024 + 1 };
  await assert.rejects(readBackupFile(oversized), /24 MiB/);
  assert.equal(reads, 1, 'reject huge files before reading');
  assert.deepEqual([...source.values], before);
});

test('portable backup and its pre-restore safety copy retain compatible legacy record fields exactly', () => {
  const { state } = performanceFixture(20, new Date('2026-11-17T10:00:00Z'));
  const legacy = JSON.parse(JSON.stringify(state));
  delete legacy.activities;
  delete legacy.reminders;
  legacy.sessions[1].session.exercises[0].logs[0].legacyAnnotation = { label: 'individual cue', weight: 0 };
  legacy.sessions[1].recordOrigin = 'original installation';
  const source = storage(JSON.stringify(legacy));
  const destination = storage(JSON.stringify(legacy));
  const backup = createLocalClient(source).exportBackup();
  assert.deepEqual(JSON.parse(backup).data, legacy);

  const receiving = createLocalClient(destination);
  receiving.importBackup(backup);
  const { restoreGeneration, ...persisted } = JSON.parse(destination.getItem(STORAGE_KEY)!);
  assert.match(restoreGeneration, /^[0-9a-f-]{36}$/);
  assert.deepEqual(persisted, legacy);
  assert.deepEqual(JSON.parse(receiving.previousRestoreCopy()!.text).data, legacy);

  const reopened = createLocalClient(destination);
  const read = reopened.requestSync('/api/tracker');
  assert.ok(Array.isArray(read.activities), 'the tracker still receives validated legacy defaults');
  assert.deepEqual(JSON.parse(reopened.exportBackup()).data, legacy);
});
