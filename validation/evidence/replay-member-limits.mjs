import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [candidateRoot, fixtureDir] = process.argv.slice(2);
const { createLocalClient, STORAGE_KEY, PRE_RESTORE_KEY } = await import(pathToFileURL(resolve(candidateRoot, 'src/storage.ts')));
const sample = JSON.parse(readFileSync(resolve(fixtureDir, '40.json'), 'utf8'));
const weekly = {name: 'Fixture', kind: 'strength', minutes: 45, note: '', exercises: []};
const plan = Array.from({length: 7}, () => structuredClone(weekly));
const profile = {plan, bodyWeight: null, restSeconds: 120};
const prior = {schemaVersion: 1, profileVersion: 1, profile, sessions: [], activities: [], nutrition: [], reminders: {items: [], entries: []}};
const session = sample.sessions[0].session;
const exercise = sample.profile.plan[0].exercises[0];
const sequence = (n, make) => Array.from({length: n}, (_, i) => make(i));
const uuid = i => '00000000-0000-4000-8000-' + String(i).padStart(12, '0');
const date = i => new Date(Date.UTC(2026, 0, 4 + i)).toISOString().slice(0, 10);
const phase = {version: 1, revision: '9', startDate: '2026-01-05', matchWeeks: []};
const drill = i => ({key: 'drill-' + i, name: 'Drill', cue: '', target: '', done: false});
const draft = i => ({date: date(i), slot: 'main', plan: weekly});
const archive = {savedAt: 1, plan};
const specs = [];
function property(label, limit, make, select, fixed = false) {
  specs.push({label, limit, fixed, build: n => ['/api/tracker', {action: 'profile', expectedVersion: 1, profile: {...profile, ...make(n)}}], select: value => select(value.profile)});
}
for (const [field, limit, make] of [
  ['calendarMatches', 2000, i => ({date: date(7 * i), scheduled: true})],
  ['dailyReadiness', 4000, i => ({date: date(i), feeling: 'normal'})],
  ['trainingPhases', 1000, i => ({startDate: date(i), endDate: date(i), phase: 'deload'})],
  ['matchWeeks', 8, i => i + 1], ['matchTimes', 8, i => ({week: i + 1, startTime: '16:00'})],
  ['rescheduledLowerDates', 100, i => date(6 + 7 * i)], ['readiness', 100, i => ({date: date(i), status: 'green'})],
]) {
  property('masterProgram.' + field, limit, n => ({masterProgram: {...phase, [field]: sequence(n, make)}}), p => p.masterProgram[field]);
  if (field === 'calendarMatches' || field === 'dailyReadiness') {
    property('coachRecords.' + field, limit, n => ({coachRecords: {[field]: sequence(n, make)}}), p => p.coachRecords[field]);
  }
}
property('profile.sessionDrafts', 1000, n => ({sessionDrafts: sequence(n, draft)}), p => p.sessionDrafts);
property('profile.masterProgramBackup.sessionDrafts', 1000, n => ({masterProgramBackup: {...archive, sessionDrafts: sequence(n, draft)}}), p => p.masterProgramBackup.sessionDrafts);
property('profile.masterProgramArchive', 20, n => ({masterProgramArchive: sequence(n, i => ({...archive, savedAt: i}))}), p => p.masterProgramArchive);
property('profile.customWorkouts', 100, n => ({customWorkouts: sequence(n, i => ({...weekly, id: uuid(i)}))}), p => p.customWorkouts);
for (const field of ['plan', 'preMasterPlan', 'masterMatchWeekend']) {
  property('profile.' + field, field === 'masterMatchWeekend' ? 2 : 7, n => ({[field]: sequence(n, () => weekly)}), p => p[field], true);
}
for (const [field, limit, make] of [['exercises', 40, i => ({...exercise, key: 'exercise-' + i})], ['warmup', 20, drill], ['cooldown', 20, drill]]) {
  property('day.' + field, limit, n => ({plan: [{...weekly, [field]: sequence(n, make)}, ...plan.slice(1)]}), p => p.plan[0][field]);
}
property('profile.volleyballSchedule.days', 7, n => ({volleyballSchedule: {days: sequence(n, i => i), startTime: '20:00', endTime: '22:00', timeZone: 'Europe/Berlin'}}), p => p.volleyballSchedule.days);
const equipment = ['bodyweight', 'dumbbells', 'bands', 'machines', 'barbell'];
property('profile.trainingPreferences.equipment', 5, n => ({trainingPreferences: {goal: 'own', experience: 'advanced', daysPerWeek: 3, location: 'gym', equipment: sequence(n, i => equipment[i % 5])}}), p => p.trainingPreferences.equipment);

for (const [field, limit, build] of [
  ['exercises', 40, n => sequence(n, i => ({...session.exercises[0], key: 'exercise-' + i, logs: [{...session.exercises[0].logs[0], id: uuid(i)}]}))],
  ['warmup', 20, n => sequence(n, drill)], ['cooldown', 20, n => sequence(n, drill)],
  ['logs', 30, n => sequence(n, i => ({...session.exercises[0].logs[0], id: uuid(i)}))],
]) {
  specs.push({label: 'session.' + field, limit, build: n => ['/api/tracker', {action: 'session', expectedVersion: 0, session: {
    ...session, ...(field === 'logs' ? {exercises: [{...session.exercises[0], logs: build(n)}]} : {[field]: build(n)}),
  }}], select: state => field === 'logs' ? state.sessions[0].session.exercises[0].logs : state.sessions[0].session[field]});
}
const food = {name: 'Example', portion: '', calories: 1, protein: 0, carbs: null, fat: null};
specs.push({label: 'meal.foods', limit: 30, build: n => ['/api/nutrition', {id: 'meal', expectedVersion: 0, date: date(0), payload: {kind: 'meal', name: 'Example meal', foods: sequence(n, () => food), source: 'manual', notes: '', assumptions: '', confidence: null}}], select: s => s.nutrition[0].payload.foods});
const reminder = {id: 'example', name: 'Lunch', kind: 'meal', instructions: 'Lunch', schedule: 'once-daily', timing: 'meal', time: null, confirmed: true, enabled: true};
specs.push({label: 'reminder.days', limit: 7, build: n => ['/api/reminders', {action: 'reminder', expectedVersion: 0, reminder: {...reminder, days: sequence(n, i => i)}}], select: s => s.reminders.items[0].reminder.days});
specs.push({label: 'activity import batch', limit: 500, build: n => ['/api/tracker', {action: 'activity-batch', activities: sequence(n, i => ({id: uuid(i), date: date(i), type: 'walk', name: 'Walk', durationMinutes: 10, distanceKm: null, intensity: 'easy', bodyWeightKg: 70, watchCalories: null, notes: '', createdAt: 1, deletedAt: null}))}], select: s => s.activities});

for (const spec of specs) {
  for (const n of [spec.limit - 1, spec.limit, spec.limit + 1]) {
    const raw = JSON.stringify(prior);
    const values = new Map([[STORAGE_KEY, raw], [PRE_RESTORE_KEY, 'untouched fallback']]);
    const port = {getItem: k => values.get(k) ?? null, setItem: (k, v) => values.set(k, v), removeItem: k => values.delete(k)};
    const request = spec.build(n);
    const save = () => createLocalClient(port).requestSync(...request);
    const accepted = spec.fixed ? n === spec.limit : n <= spec.limit;
    if (accepted) {
      save();
      const saved = JSON.parse(createLocalClient(port).exportBackup()).data;
      assert.equal(spec.select(saved).length, n, spec.label);
      assert.deepEqual(saved, JSON.parse(values.get(STORAGE_KEY)), spec.label);
    } else {
      const reasons = { profile: /valid training plan/, session: /valid workout/, reminder: /valid reminder instructions/,
        'activity-batch': /between 1 and 500/, nutrition: /valid nutrition amounts/ };
      assert.throws(save, reasons[request[1].action ?? 'nutrition'], spec.label);
      assert.equal(port.getItem(STORAGE_KEY), raw, spec.label);
      assert.deepEqual(JSON.parse(createLocalClient(port).exportBackup()).data, prior, spec.label);
    }
    assert.equal(port.getItem(PRE_RESTORE_KEY), 'untouched fallback', spec.label);
    console.log(JSON.stringify({field: spec.label, limit: spec.limit, size: n, accepted, freshReadVerified: true, oldSafetyCopyUnchanged: true}));
  }
}
