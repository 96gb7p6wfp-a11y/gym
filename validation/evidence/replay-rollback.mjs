import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const [mainRoot, candidateRoot, fixtureDir] = process.argv.slice(2);
const loadClient = root => import(pathToFileURL(resolve(root, 'src/storage.ts')));
const main = await loadClient(mainRoot);
const candidate = await loadClient(candidateRoot);
assert.equal(main.STORAGE_KEY, candidate.STORAGE_KEY);

function memoryStore(raw) {
  const values = new Map(raw ? [[main.STORAGE_KEY, raw]] : []);
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
}
const records = client => JSON.parse(client.exportBackup()).data;

async function logFirstSet(client) {
  const active = (await client.request('/api/tracker')).sessions.find(row => row.session.status === 'active');
  const log = active.session.exercises[0].logs[0];
  Object.assign(log, {kg: 62.5, reps: 7, done: true});
  const result = await client.request('/api/tracker', {action: 'session', session: active.session, expectedVersion: active.version});
  assert.equal(result.version, active.version + 1);
  return log.id;
}

for (const size of [40, 500, 1000]) {
  const seed = readFileSync(resolve(fixtureDir, size + '.json'), 'utf8');
  const original = JSON.parse(seed);
  const oldReference = main.createLocalClient(memoryStore(seed));
  const target = await logFirstSet(oldReference);
  const expectedOldView = records(oldReference);

  const shared = memoryStore(seed);
  const updated = candidate.createLocalClient(shared);
  assert.equal(await logFirstSet(updated), target);
  const archive = updated.exportBackup();
  const saved = JSON.parse(archive).data;
  assert.ok(isDeepStrictEqual(saved.profile, original.profile), 'The candidate changed the saved profile');
  const completed = state => state.sessions.filter(row => row.session.status === 'completed');
  assert.equal(completed(saved).length, size);
  assert.ok(isDeepStrictEqual(completed(saved), completed(original)), 'The candidate changed historical workouts');
  const savedRaw = shared.getItem(main.STORAGE_KEY);
  const rolledBack = main.createLocalClient(shared);
  const oldRead = records(rolledBack);
  assert.ok(isDeepStrictEqual(oldRead, expectedOldView), 'Rolling back changes the previous main client view');
  assert.equal(shared.getItem(main.STORAGE_KEY), savedRaw, 'Read-only rollback changed a storage byte');

  const empty = memoryStore();
  main.createLocalClient(empty).importBackup(archive);
  assert.ok(isDeepStrictEqual(records(main.createLocalClient(empty)), expectedOldView), 'An old client cannot restore the complete expected view');
  assert.ok(isDeepStrictEqual(records(candidate.createLocalClient(shared)), saved), 'Reopening the candidate changed the export');
  console.log(JSON.stringify({workouts: size, activeWorkouts: 1, set: {kg: 62.5, reps: 7, id: target}, backupUtf8Bytes: Buffer.byteLength(archive),
    savedProfileAndCompletedWorkoutsEqual: true, oldViewExactlyMatchesReference: true, oldReadPreservesPrimaryBytes: true,
    oldClientRestoresAllRecords: true, candidateReopensExactRecords: true,
    oldExportExactlyMatchesCandidate: isDeepStrictEqual(oldRead, saved),
    normalizedByOldExporter: [...new Set([...Object.keys(oldRead), ...Object.keys(saved)])].filter(key => !isDeepStrictEqual(oldRead[key], saved[key]))}));
}
