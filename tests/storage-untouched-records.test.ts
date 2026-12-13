import assert from 'node:assert/strict';
import test from 'node:test';
import { createLocalClient, STORAGE_KEY } from '../src/storage.ts';
import { performanceFixture } from './v16-performance-fixture.ts';

test('ordinary edits after restore preserve untouched legacy records and optional absences through fresh reads', () => {
  const values = new Map<string, string>();
  const port = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
  const { state, today } = performanceFixture(40);
  const legacy = JSON.parse(JSON.stringify(state));
  delete legacy.activities;
  delete legacy.reminders;
  legacy.installationTag = 'compatible extension';
  const historical = legacy.sessions.slice(1);
  historical[0].session.exercises[0].logs[0].legacyNote = { value: 'elbow cue' };
  historical[0].legacyMarker = 'history record';
  legacy.nutrition = [{ id: 'old-weight', date: today, payload: { kind: 'weight', kg: 64, scale: 'home' }, version: 1 }];
  const hiddenMeal = structuredClone(legacy.nutrition[0]);
  const client = createLocalClient(port);
  client.importBackup(JSON.stringify({ app: 'Setline', version: 1, data: legacy }));
  function verify() {
    const current = JSON.parse(values.get(STORAGE_KEY)!);
    assert.deepEqual(current.sessions.slice(1), historical);
    assert.deepEqual(current.nutrition.find((row: { id: string }) => row.id === 'old-weight'), hiddenMeal);
    assert.equal(Object.hasOwn(current, 'activities'), false);
    assert.equal(Object.hasOwn(current, 'reminders'), false);
    assert.equal(current.installationTag, legacy.installationTag);
    const reopened = createLocalClient(port);
    assert.equal((reopened.requestSync('/api/tracker').sessions as unknown[]).length, state.sessions.length);
    assert.deepEqual(JSON.parse(reopened.exportBackup()).data.sessions.slice(1), historical);
  }
  client.requestSync('/api/nutrition', { id: 'new-weight', date: today, payload: { kind: 'weight', kg: 65 }, expectedVersion: 0 });
  verify();
  client.requestSync('/api/tracker', { action: 'profile', profile: { ...state.profile, restSeconds: 100 }, expectedVersion: state.profileVersion });
  verify();
  const active = state.sessions[0].session;
  active.notes = 'changed';
  client.requestSync('/api/tracker', { action: 'session', session: active, expectedVersion: state.sessions[0].version });
  verify();
});
