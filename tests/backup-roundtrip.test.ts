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
  assert.throws(() => client.exportBackup(), /10 MiB/);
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
  assert.throws(() => checkBackupSize(exact.replace('spaced', 'spacedé')), /10 MiB/);
});

test('multi-byte notes round-trip at the Web Storage code-unit boundary and reject a one-unit overflow atomically', async () => {
  const { state } = performanceFixture(20, new Date('2026-11-17T10:00:00Z'));
  const history = state.sessions[1];
  state.sessions = Array.from({ length: 2400 }, () => ({
    version: history.version,
    session: { ...history.session, id: crypto.randomUUID(), notes: '', exercises: [] },
  }));
  const envelope = { app: 'Setline', version: 1, exportedAt: '2026-11-17T10:00:00.000Z', data: state };
  // An astral character consumes two units. Quotes, spaces and backslashes
  // inside the note must survive both token scanning and the UTF-8 file path.
  state.sessions[0].session.notes = '🏐  阻力 "调整" \\';
  const maxUnits = 5 * 1024 * 1024 + 128;
  let remaining = maxUnits - JSON.stringify(envelope).length;
  for (const { session } of state.sessions) {
    const add = Math.min(remaining, 2000 - session.notes.length);
    session.notes += '健'.repeat(add);
    remaining -= add;
    if (!remaining) break;
  }
  assert.equal(remaining, 0);
  const bytes = JSON.stringify(envelope);
  assert.equal(bytes.length, maxUnits);
  assert.ok(Buffer.byteLength(bytes) > MAX_BACKUP_BYTES);
  const shorter = bytes.replace('🏐', '球');
  assert.equal(shorter.length, maxUnits - 1);
  assert.doesNotThrow(() => checkBackupSize(shorter));
  assert.equal(await readBackupFile(new Blob([shorter])), shorter);
  const pretty = JSON.stringify(envelope, null, 2);
  assert.equal(await readBackupFile(new Blob([pretty])), bytes);
  assert.equal(previewBackup(pretty).workouts, 2400);
  const destination = storage(JSON.stringify(state));
  const client = createLocalClient(destination);
  client.importBackup(pretty);
  const fresh = createLocalClient(destination);
  const exported = fresh.exportBackup();
  assert.deepEqual(JSON.parse(exported).data, JSON.parse(bytes).data);
  assert.equal(exported.length, maxUnits);
  const copy = fresh.previousRestoreCopy();
  assert.ok(copy && !copy.recovery);
  assert.deepEqual(JSON.parse(copy.text).data, JSON.parse(bytes).data);

  const larger = bytes.replace('🏐', '🏐球');
  assert.equal(larger.length, maxUnits + 1);
  const before = [...destination.values];
  assert.throws(() => fresh.importBackup(larger), /10 MiB/);
  await assert.rejects(readBackupFile(new Blob([larger])), /10 MiB/);
  assert.deepEqual([...destination.values], before);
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
  const importFile = async (file: Parameters<typeof readBackupFile>[0]) => client.importBackup(await readBackupFile(file));
  await assert.rejects(importFile(new File([malformed], 'split-number.json')), /not valid JSON/);

  class InterruptedFile extends Blob {
    override slice(start?: number, end?: number): Blob {
      if (start) throw new Error('File read interrupted');
      return super.slice(start, end);
    }
  }
  await assert.rejects(importFile(new InterruptedFile([' '.repeat(MAX_BACKUP_BYTES + 1)])), /interrupted/);
  class TruncatedFile extends Blob {
    override slice(start?: number, end?: number): Blob {
      return start ? new Blob() : super.slice(start, end);
    }
  }
  await assert.rejects(importFile(new TruncatedFile([client.exportBackup(), ' '.repeat(MAX_BACKUP_BYTES)])), /read completely/);
  const oversized = new File(['{"note":"', 'x'.repeat(MAX_BACKUP_BYTES), '"}'], 'too-large.json');
  await assert.rejects(importFile(oversized), /10 MiB/);
  assert.deepEqual([...source.values], before);
});

test('a legacy official export above 24 MiB restores every record using bounded reads', async () => {
  const { state } = performanceFixture(2360 * 20, new Date('2026-11-17T10:00:00Z'));
  const envelope = { app: 'Setline', version: 1, exportedAt: '2026-11-17T10:00:00Z', data: state };
  const expected = JSON.stringify(envelope);
  class SlicedOnlyFile extends Blob {
    override async arrayBuffer(): Promise<ArrayBuffer> { throw new Error('whole-file read'); }
    override slice(start = 0, end = this.size): Blob {
      assert.ok(end - start <= 256 * 1024, 'each legacy input read is bounded');
      return super.slice(start, end);
    }
  }
  const file = new SlicedOnlyFile([JSON.stringify(envelope, null, 2)]);
  assert.ok(file.size > 24 * 1024 * 1024 && Buffer.byteLength(expected) <= MAX_BACKUP_BYTES);
  const compact = await readBackupFile(file);
  assert.equal(compact === expected, true, 'compaction preserves every JSON token exactly');
  const target = storage();
  createLocalClient(target).importBackup(compact);
  assert.deepEqual(JSON.parse(createLocalClient(target).exportBackup()).data, JSON.parse(expected).data);
});

test('legacy slices preserve Unicode, escaped quotes, and token boundaries', async () => {
  // Put the first byte of a four-byte character at the end of one read.
  const text = JSON.stringify({ note: 'x'.repeat(128 * 1024 - 10) + '🏐  "back\\slash' });
  assert.equal(Buffer.from(text).indexOf(Buffer.from('🏐')), 128 * 1024 - 1);
  const padding = ' '.repeat(MAX_BACKUP_BYTES);
  assert.equal(await readBackupFile(new Blob([text, padding])), text);
  for (const token of ['tr ue', '1 e2', '1 2']) {
    await assert.rejects(readBackupFile(new Blob(['{"value":' + token + '}', padding])), /not valid JSON/);
  }
  const invalid = new Blob(['{"note":"', new Uint8Array([0xe2, 0x28, 0xa1]), '"}', padding]);
  await assert.rejects(readBackupFile(invalid), /invalid UTF-8/);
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
