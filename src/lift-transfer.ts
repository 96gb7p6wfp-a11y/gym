import { csvRows } from './csv.ts';
import { SessionSchema } from './domain.js';
import { findLibraryExercise } from './exercise-library.ts';
import type { PerformanceData } from './performance-data.ts';
import type { ReportSession } from './weekly-report.ts';

type Unit = 'kg' | 'lb';
type Exercise = ReportSession['exercises'][number];
export type LiftPreview = {
  source: 'Strong' | 'Hevy';
  unit: Unit;
  needsUnit: boolean;
  sessions: ReportSession[];
  skipped: number;
  duplicates: number;
  mapping: Map<string, string>;
};

function dateAndTime(value: string) {
  // Both exports use local wall time. Reject ambiguous numeric dates and invalid rollover dates.
  const iso = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  const english = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4}),? (\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  const month = english ? 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ').indexOf(english[2].toLowerCase()) + 1 : 0;
  const parts = iso ? iso.slice(1).map(Number) : english ? [+english[3], month, +english[1], +english[4], +english[5], Number(english[6] || 0)] : [];
  const [y, m, d, h, min, sec] = parts;
  const start = new Date(y, m - 1, d, h, min, sec || 0);
  if (!Number.isFinite(+start) || start.getFullYear() !== y || start.getMonth() + 1 !== m || start.getDate() !== d
    || start.getHours() !== h || start.getMinutes() !== min || +start < 0 || +start > Date.now()) {
    throw new Error('Use a past local date and time such as 2026-01-02 15:00:00.');
  }
  return { start, date: [y, m, d].map(n => String(n).padStart(2, '0')).join('-') };
}

function durationMs(value: string) {
  const match = /^(?:(\d+)h\s*)?(?:(\d+)m\s*)?(?:(\d+)s)?$/.exec(value);
  if (match) return ((+match[1] || 0) * 3600 + (+match[2] || 0) * 60 + (+match[3] || 0)) * 1000;
  const clock = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(value);
  if (clock) return (+clock[1] * 3600 + +clock[2] * 60 + +clock[3]) * 1000;
  if (/^\d+$/.test(value)) return +value * 1000;
  throw new Error('Use duration in h/m/s or hh:mm:ss.');
}

function decimal(text: string) {
  return /^\d+(?:[.,]\d+)?$/.test(text) ? Number(text.replace(',', '.')) : NaN;
}

export function previewLifts(input: string, existing: readonly ReportSession[], unit: Unit = 'kg', dumbbells: 'unknown' | 'each' | 'pair' = 'unknown'): LiftPreview {
  const text = input.replace(/^\uFEFF/, '');
  const [header, ...rows] = csvRows(text, 10000, text.split(/[\r\n]/, 1)[0].includes(';') ? ';' : ',', 'sets');
  const keys = header?.map(value => value.toLowerCase().replace(/[^a-z0-9]/g, '')) ?? [];
  const has = (key: string) => keys.includes(key);
  const hevy = ['title', 'starttime', 'exercisetitle', 'setindex', 'settype'].every(has);
  const strong = ['date', 'workoutname', 'exercisename', 'setorder'].every(has);
  const weights = ['weight', 'weightkg', 'weightlb', 'weightlbs'].filter(has);
  if ((!hevy && !strong) || !has('reps') || weights.length !== 1 || !rows.length || new Set(keys).size !== keys.length) {
    throw new Error('Choose a Strong or Hevy CSV with workout, date, exercise, set, weight and reps columns.');
  }
  const weightKey = weights[0];
  const preview: LiftPreview = { source: hevy ? 'Hevy' : 'Strong', unit: weightKey === 'weight' ? unit : weightKey === 'weightkg' ? 'kg' : 'lb',
    needsUnit: weightKey === 'weight', skipped: 0, duplicates: 0, sessions: [], mapping: new Map() };
  const existingStarts = new Set(existing.map(item => Math.floor(item.startedAt / 60000)));
  const duplicateStarts = new Set<number>();
  const sessions = new Map<number, ReportSession>();
  const setIds = new Set<string>();
  const exercises = new Map<string, Exercise>();
  for (const [index, row] of rows.entries()) {
    try {
      if (row.length !== keys.length) throw new Error('Column count differs from the header.');
      const field = (key: string) => row[keys.indexOf(key)]?.trim() || '';
      const order = field(hevy ? 'setindex' : 'setorder');
      const kind = field('settype').toLowerCase();
      if (/^(w|warm[ -]?up|r|rest|timer|cardio)$/i.test(order) || /^(warm[ -]?up|rest|cardio)$/.test(kind)
        || (!Number(field('reps')) && Number(field('durationseconds') || field('seconds') || field('distancekm') || field('distance')) > 0)) {
        preview.skipped++;
        continue;
      }
      if (!/^\d+$/.test(order) || (kind && !['normal', 'working', 'dropset', 'failure'].includes(kind))) throw new Error('Check the set order and type.');
      const { start, date } = dateAndTime(field(hevy ? 'starttime' : 'date'));
      const minute = Math.floor(+start / 60000);
      if (existingStarts.has(minute)) { duplicateStarts.add(minute); continue; }
      const name = field(hevy ? 'title' : 'workoutname');
      const lift = field(hevy ? 'exercisetitle' : 'exercisename');
      if (!lift || lift.length > 120 || !name || name.length > 80) throw new Error('Check workout and exercise names.');
      const identity = JSON.stringify([minute, lift.toLowerCase()]);
      const setId = identity + ':' + Number(order);
      if (setIds.has(setId)) throw new Error('Repeated set number for this exercise. Remove duplicate rows first.');
      setIds.add(setId);
      const kg = Math.round(decimal(field(weightKey) || '0') * (preview.unit === 'lb' ? 0.45359237 : 1) * 100) / 100;
      const reps = decimal(field('reps'));
      const rpe = field('rpe') ? decimal(field('rpe')) : 0;
      if (!(kg >= 0 && kg <= 500 && Number.isInteger(reps) && reps > 0 && reps <= 100 && (rpe === 0 || (rpe >= 1 && rpe <= 10)))) {
        throw new Error('Check weight (0–500 kg), reps (1–100) and RPE (1–10).');
      }
      const elapsedMs = hevy ? (field('endtime') ? +dateAndTime(field('endtime')).start - +start : 0) : durationMs(field('duration'));
      if (elapsedMs < 0 || elapsedMs > 24 * 3600000) throw new Error('Check the workout duration.');
      let session = sessions.get(minute);
      if (!session) {
        session = { id: crypto.randomUUID(), date, day: (start.getDay() + 6) % 7, name, kind: 'strength', status: 'completed',
          startedAt: +start, finishedAt: +start + elapsedMs, elapsedMs, runningSince: null, bodyWeight: null,
          met: 3.5, watchCalories: null, notes: 'Imported from ' + preview.source, exercises: [] };
        sessions.set(minute, session);
      }
      if (session.startedAt !== +start || session.name !== name || session.elapsedMs !== elapsedMs) throw new Error('Conflicting workouts start in the same minute.');
      let exercise = exercises.get(identity);
      if (!exercise) {
        const reversed = lift.replace(/^(.+) \(([^()]+)\)$/, '$2 $1');
        const match = findLibraryExercise({ name: lift }) ?? findLibraryExercise({ name: reversed });
        const item = match && match.mode !== 'timed' && !match.measurement && !match.quantityUnit ? match : undefined;
        if (!kg && item?.mode === 'weight') throw new Error('Enter the actual weight for ' + lift + '.');
        exercise = {
          key: 'csv-' + lift.toLowerCase().slice(0, 116), exerciseId: item?.id, name: item?.name ?? lift, group: item?.muscles[0] ?? 'Imported',
          sets: 1, target: 'Imported', mode: item?.mode ?? (kg ? 'weight' : 'bodyweight'), rest: item?.rest ?? 0, perSide: item?.perSide ?? false,
          elapsedMs: 0, runningSince: null, logs: [],
        };
        preview.mapping.set(lift, item ? item.name + (item.perSide ? ' · per side' : '') : 'Separate custom history');
        exercises.set(identity, exercise);
        session.exercises.push(exercise);
      }
      if (exercise.mode === 'weight' && !kg) throw new Error('Missing weight for ' + lift + '.');
      // Only mapped dumbbell lifts are eligible. Unknown weights stay in
      // their own legacy identity and cannot seed per-hand recommendations.
      const perHand = !!exercise.exerciseId && exercise.mode === 'weight' && /dumbbell/i.test(exercise.name);
      if (perHand && dumbbells !== 'unknown') exercise.loadBasis = 'per-hand';
      if (perHand && dumbbells === 'unknown') exercise.equipmentLabel = 'Imported · weight basis unknown';
      const load = perHand && dumbbells === 'pair' ? Math.round(kg * 50) / 100 : kg;
      exercise.logs.push({ id: crypto.randomUUID(), kg: load || null, reps, seconds: null, done: true, rir: rpe ? 10 - rpe : null, originalSetIndex: Number(order) });
      exercise.sets = Math.min(20, exercise.logs.length);
      if (exercise.logs.length > 30 || session.exercises.length > 40 || sessions.size > 500) throw new Error('Split this file into smaller workouts or batches.');
    } catch (error) {
      throw new Error('Row ' + (index + 2) + ' · ' + (error as Error).message);
    }
  }
  preview.duplicates = duplicateStarts.size;
  for (const session of sessions.values()) {
    for (const exercise of session.exercises) {
      exercise.logs.sort((a, b) => a.originalSetIndex! - b.originalSetIndex!);
      for (const log of exercise.logs) delete log.originalSetIndex;
    }
    const result = SessionSchema.safeParse(session);
    if (!result.success) throw new Error('Check the values in ' + session.name + ' on ' + session.date + '.');
    preview.sessions.push(result.data);
  }
  preview.sessions.sort((a, b) => b.startedAt - a.startedAt);
  return preview;
}

function csvCell(value: string | number | undefined | null) {
  let text = String(value ?? '');
  // Quoting alone does not stop spreadsheets from evaluating formula cells.
  if (/^\s*[=+@\-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function exportLifts(sessions: readonly ReportSession[], performance: PerformanceData, from = '', through = '') {
  if (from && through && from > through) throw new Error('Choose an end date on or after the start date.');
  const include = (date: string) => (!from || date >= from) && (!through || date <= through);
  const rows = ['date,workout,exercise,equipment,set,status,kg,reps,rir,seconds,measurement,cm,per_side,form_break,load_basis,series_role'];
  type Value = string | number | null | undefined;
  function row(...cells: Value[]) { rows.push(Array.from({ length: 16 }, (_, i) => csvCell(cells[i])).join(',')); }
  for (const session of sessions) {
    if (session.status !== 'completed' || session.deletedAt != null || !include(session.date)) continue;
    for (const warmup of session.archivedWarmups ?? []) {
      for (const [i, log] of warmup.rampSets.entries()) row(session.date, session.name, warmup.name, '', i + 1, 'warmup', log.kg, log.reps);
    }
    for (const ex of session.exercises) {
      const prefix = [session.date, session.name, ex.name, ex.equipmentLabel];
      for (const [i, log] of (ex.rampSets ?? []).entries()) row(...prefix, i + 1, 'warmup', log.kg, log.reps);
      for (const [i, log] of ex.logs.entries()) {
        if (!log.done) { row(...prefix, i + 1, 'not completed'); continue; }
        row(...prefix, i + 1, ex.preparationOnly ? 'preparation' : 'working', log.kg, log.reps, log.rir, log.seconds, ex.measurement, log.measurementCm,
          ex.perSide ? 'yes' : 'no', log.formBreak == null ? '' : log.formBreak ? 'yes' : 'no', ex.loadBasis, ex.seriesRole);
      }
    }
  }
  for (const jump of performance.jumps) if (include(jump.date)) row(jump.date, 'Jump test', jump.type, '', '', jump.source ?? 'measured', '', '', '', '', jump.measurement, jump.cm);
  for (const sprint of performance.sprints ?? []) if (include(sprint.date)) row(sprint.date, 'Sprint test', sprint.distanceM + ' m', '', '', sprint.timingMethod, '', '', '', sprint.seconds);
  if (rows.length === 1) throw new Error('No finished sets or tests in this date range.');
  return rows.join('\r\n') + '\r\n';
}
