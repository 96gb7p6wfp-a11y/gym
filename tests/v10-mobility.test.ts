import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, ProfileSchema, SessionSchema, createSession } from '../src/domain.js';
import { preWorkoutRecovery } from '../src/pre-workout.ts';
import { getSessionPreparation, getQuickWarmup, getQuickWarmupPresentation } from '../src/session-preparation.ts';
import { createLocalClient, STORAGE_KEY } from '../src/storage.ts';
import { enabledMovements, markMovement, mobilityInfo, mobilityLibrary, v10Cooldown } from '../src/v10-mobility.ts';
import { createV10VolleyballMasterPlan, v10Readiness } from '../src/volleyball-v10-plan.ts';
import { applyV9Clearance } from '../src/volleyball-v9-plan.ts';
import { getPreparationStatus, resetDraftPreparation } from '../src/workout-drafts.ts';

const week = createV10VolleyballMasterPlan();
const prepare = (plan: typeof week[number]) => getSessionPreparation({ ...plan, phase: 'warmup', items: plan.warmup });

test('V10 uses a single dynamic sequence, a matched cooldown and separate optional recovery', () => {
  const snapshot = structuredClone(week);
  for (const [index, day] of week.entries()) {
    const prep = prepare(day);
    assert.deepEqual(getQuickWarmup(day, prep), prep);
    assert.deepEqual(prep, day.warmup);
    assert.deepEqual(getSessionPreparation({ ...day, items: day.cooldown, phase: 'cooldown' }), day.cooldown);
    if (day.kind !== 'recovery') assert.equal(getQuickWarmupPresentation(day).duration, '5–8 min');
    assert.equal(prep.some(step => /stretch/i.test(step.name)), false);
    assert.equal(prep.some(step => /jump/i.test(step.name)), index === 2);
    assert.equal(prep.some(step => /rehearsal sets/i.test(step.name)), day.kind === 'strength');
    for (const step of [...prep, ...day.cooldown!]) {
      const guide = mobilityInfo(step);
      assert.ok(guide && guide.seconds > 0 && guide.purpose && guide.alternative && step.target && step.cue && !step.done);
    }
  }
  assert.deepEqual(week[5].cooldown, v10Cooldown('recovery'));
  assert.deepEqual(preWorkoutRecovery(week[0]).cooldown, week[5].cooldown);
  assert.match(week[2].cooldown!.find(step => step.name === 'Gastrocnemius Stretch')!.cue, /Skip for Achilles discomfort/);
  assert.deepEqual(week, snapshot);
});

test('V10 respects reduced prescriptions, disabled movements, manual checks and skips', () => {
  const limited = applyV9Clearance(week[2], { impact: 'restricted', heavyLifting: 'restricted' });
  assert.equal(prepare(limited).some(step => /jump|rehearsal sets/i.test(step.name)), false);
  assert.equal(prepare(v10Readiness(week[2], 'yellow')).some(step => /jump/i.test(step.name)), false);
  assert.deepEqual(prepare(v10Readiness(week[2], 'red')), []);
  const prefs = { disabled: mobilityLibrary.map(step => step.key), instructions: [] };
  const enabled = enabledMovements(v10Cooldown('recovery'), prefs);
  assert.deepEqual(getSessionPreparation({ ...week[5], phase: 'cooldown', items: enabled }), []);
  const item = week[0].warmup![0];
  const skipped = markMovement([{ ...item, done: true }], item.key, false, true);
  assert.equal(skipped[0].done, false);
  assert.equal(getPreparationStatus(skipped), 'not-recorded');
  assert.equal(getPreparationStatus(markMovement(skipped, item.key, true)), 'prepared');
  const draft = { plan: { ...week[0], warmup: skipped }, date: '2026-11-02', slot: 'main' as const };
  assert.deepEqual(resetDraftPreparation(draft).plan.warmup, [item]);
  assert.equal(mobilityInfo({ ...item, name: 'Custom' }), undefined);
});

test('backup preserves private mobility preferences and skipped recovery separately from completed movements', () => {
  const [first, second] = week[5].cooldown!;
  const preferences = { disabled: ['v10-prep-pec'], instructions: [{ key: first.key, text: 'Synthetic note' }] };
  const profile = ProfileSchema.parse({ ...DEFAULT_PROFILE, plan: week, mobilityPreferences: preferences });
  const session = SessionSchema.parse(createSession(profile.plan[5], 5, '2026-11-07', profile, []));
  session.cooldown = markMovement(markMovement(session.cooldown!, first.key, false, true), second.key, true);
  const values = new Map([[STORAGE_KEY, JSON.stringify({
    schemaVersion: 1, profile, profileVersion: 1, sessions: [{ session, version: 1 }], nutrition: [], activities: [],
  })]]);
  const client = () => createLocalClient({
    getItem: key => values.get(key) ?? null, setItem: (key, value) => { values.set(key, value); },
    removeItem: key => { values.delete(key); },
  });
  const backup = client().exportBackup();
  values.clear();
  client().importBackup(backup);
  const restored = JSON.parse(client().exportBackup()).data;
  assert.deepEqual(restored.profile.mobilityPreferences, preferences);
  assert.deepEqual(restored.sessions[0].session.cooldown, session.cooldown);
});
