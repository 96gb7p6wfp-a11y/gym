import { PreviousPerformanceIndex } from './history-cache.ts';
import { getProgressionRecommendation, isOneRepMaxExercise, repRange } from './performance-insights.ts';
import { initialSetDraft } from './workout-reuse.ts';
import { adjustedWorkoutLoad, exerciseLoadIncrement } from './workout-input-steps.ts';
import type { ReadinessEntry } from './performance-data';
import type { ReportSession } from './weekly-report';

type Exercise = ReportSession['exercises'][number];
type SetLog = Exercise['logs'][number];
export type SetTarget = NonNullable<SetLog['coach']>;
export type Coaching = NonNullable<ReportSession['coaching']>;
export type ReadinessFlag = NonNullable<Coaching['flags']>[number];

function protectedField(log: SetLog, field: 'kg' | 'reps') {
  const source = log.inputSources?.[field];
  return source === 'manual' || source === 'planned' || (!source && log[field] != null);
}

function prescribe(log: SetLog, coach: SetTarget): SetLog {
  const next = { ...log, coach, inputSources: { ...log.inputSources } };
  for (const field of ['kg', 'reps'] as const) {
    if (protectedField(log, field)) continue;
    if (next[field] !== coach[field]) {
      next[field] = coach[field];
      next.inputSources[field] = 'default';
    }
  }
  return next;
}

// Apply a mid-session check-in once. A later positive check-in must not add
// back work, change the running rest timer or undo an explicit adjustment.
export function easeRemainingWork(session: ReportSession, entry: ReadinessEntry): ReportSession {
  const context = session.coaching;
  if (!context?.eliteWeek || session.status !== 'active' || session.kind !== 'strength' || session.date !== entry.date
      || context.dose === 'lighter' || entry.energy !== 'low' && entry.soreness !== 'high') return session;
  const flags = new Set(context.flags);
  if (entry.energy === 'low') flags.add('energy');
  if (entry.soreness === 'high') flags.add('sore');
  const untouched = (log: SetLog) => !log.done && !log.formBreak && log.rir == null && log.measurementCm == null
    && log.seconds == null && (!protectedField(log, 'kg') || (log.kg === 0 && log.inputSources?.kg === 'planned')) && !protectedField(log, 'reps');
  const exercises = session.exercises.flatMap(item => {
    if (item.stoppedForPain || item.painReview || item.preparationOnly || item.superset || item.runningSince != null
        || item.timerSetId || item.logs.every(log => log.done)) return [item];
    const logs = item.logs.slice();
    const keep = item.jumpContactsPerRep ? 0 : Math.max(2, logs.length - 1);
    while (logs.length > keep && untouched(logs.at(-1)!)) logs.pop();
    if (!logs.length) return [];
    const rest = item.rest && Math.min(600, item.rest + 30);
    const reserve = Math.max(3, item.targetRir ?? 10 - (item.targetRpe ?? 7));
    return [{ ...item, logs, sets: Math.min(item.sets, logs.length),
      ...(rest ? { rest, restRange: rest + ' sec' } : {}),
      ...(item.targetRir != null || item.mode === 'weight' ? { targetRir: reserve, targetRpe: 10 - reserve } : {}) }];
  });
  return { ...session, exercises: exercises.length ? exercises : session.exercises,
    coaching: { ...context, dose: 'lighter', flags: [...flags] } };
}

/** One decision per exercise, projected onto the original set ordinals. Never
 * compound a reduction by applying it to an earlier generated suggestion. */
export function coachSession(session: ReportSession, sessions: readonly ReportSession[], onlyKey?: string): ReportSession {
  const context = session.coaching;
  if (!context || session.status !== 'active' || session.kind !== 'strength') return session;
  const history = sessions.filter(row => row.id !== session.id && row.status === 'completed' && row.deletedAt == null && row.date <= session.date);
  const index = new PreviousPerformanceIndex(history);
  const exercises = session.exercises.map(exercise => {
    if ((onlyKey && exercise.key !== onlyKey) || exercise.stoppedForPain) return exercise;
    const review = index.needsReview(exercise, session.date);
    const painReview = review && exercise.painReview !== false;
    const step = exerciseLoadIncrement(exercise);
    const suggestion = getProgressionRecommendation(exercise, history, session.date, {
      volleyballWithin24Hours: context.volleyballSoon,
    });
    const rir = exercise.targetRir ?? (exercise.targetRpe != null ? 10 - exercise.targetRpe : 2);
    const range = repRange(exercise.target);
    const strength = range && !exercise.preparationOnly && !exercise.quantityUnit && !exercise.measurement
      && (isOneRepMaxExercise(exercise) || (exercise.mode === 'bodyweight' && exercise.targetRir != null))
      && !/assisted/i.test(exercise.name);
    const week = context.eliteWeek;
    const elite = week != null;
    // A long gap never erases history. After four weeks out, rehearse a
    // lighter step. Require recent repeat performances before loading up.
    const latest = elite ? index.find(exercise, session.date) : null;
    const previous = latest && index.find(exercise, session.date, latest.session.id);
    const days = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 86400000;
    const irregular = !!(latest && previous && days(previous.session.date, latest.session.date) > 21);
    const sport = elite && (context.matchSoon || suggestion.sportHold
      || week === 7 && session.programSessionId === 'v10-lower-a');
    const canBuild = !sport && ![1, 4, 8].includes(week ?? 0) && context.dose === 'build' && !review && suggestion.kind !== 'quality';
    let last: SetLog | undefined;
    const logs = exercise.logs.map((log, position) => {
      if (log.done) { last = log; return log; }
      const match = review ? null : index.find(exercise, session.date, '', log.originalSetIndex ?? position);
      const old = match?.log;
      const seed = initialSetDraft(exercise, old);
      let kg = review ? null : seed.kg;
      let reps = seed.reps ?? (exercise.mode !== 'timed' && !exercise.quantityUnit ? range?.[0] ?? null : null);
      let reason: SetTarget['reason'] = old ? 'hold' : kg != null ? 'planned' : 'baseline';
      if (!strength || !range) {
        reason = 'quality';
        if (exercise.measurement || exercise.jumpContactsPerRep) reps = range?.[0] ?? reps;
      } else {
        const [low, high] = range;
        const lower = (weight: number | null) => weight == null ? null : adjustedWorkoutLoad(weight, -1, step);
        const hard = (set: SetLog) => set.formBreak || (set.reps ?? 0) < low
          || (set.rir != null && (set.rir === 0 || set.rir < rir && (set.reps === low || set.rir + 1 < rir)));
        const age = elite && match ? days(match.session.date, session.date) : 0;
        if (context.dose === 'lighter') {
          kg = lower(kg); reps = low; reason = 'lighter';
        } else if (old && age >= 28) {
          kg = lower(kg); reps = low; reason = 'return';
        } else if (old && (hard(old) || suggestion.kind === 'reduce')) {
          kg = lower(kg); reps = low; reason = 'hard';
        } else if (old && (week === 4 || week === 8)) {
          reps = low; reason = week === 4 ? 'deload' : 'test';
        } else if (old && sport) {
          reps = low; reason = 'sport';
        } else if (old && week === 1) {
          reps = low; reason = 'technique';
        } else if (old && (age > 21 || irregular && suggestion.kind === 'load')) {
          reps = low; reason = 'gap';
        } else if (old && week === 2 && suggestion.kind === 'load') {
          reason = 'repsOnly';
        } else if (old && canBuild && suggestion.kind === 'load' && suggestion.kg != null && suggestion.kg <= 2000
          && suggestion.previous?.kg === old.kg) {
          kg = suggestion.kg; reps = low; reason = 'load';
        } else if (old && canBuild && suggestion.kind === 'reps') {
          reps = Math.min(high, (reps ?? low) + 1); reason = 'reps';
        } else if (old && elite && canBuild && suggestion.kind === 'hold' && suggestion.stepTooLarge) {
          reason = 'increment';
        } else if (old && (context.dose === 'steady' || suggestion.kind === 'quality')) {
          reason = 'steady';
        }
        // Earlier sets in this workout carry more information than last week.
        // Never increase external load from a single easy set.
        if (last && last.reps != null) {
          const actual = last.kg;
          if (hard(last)) {
            const reduced = lower(actual);
            kg = kg == null || reduced == null ? reduced : Math.min(kg, reduced);
            reps = low; reason = 'hard';
          } else if (reason === 'lighter' && actual != null && last.coach?.reason !== 'lighter' && elite) {
            // A new mid-workout check-in can follow a manually chosen weight.
            // Cap at one step below that actual load, even without history.
            kg = Math.min(kg ?? actual, lower(actual)!);
          } else {
            const changed = last.inputSources?.kg === 'manual' || last.coach && ['hard', 'last', 'easy'].includes(last.coach.reason);
            if (changed || kg == null || !old || last.coach?.reason === 'baseline') {
              kg = (reason === 'lighter' || changed && last.inputSources?.kg !== 'manual') && kg != null && actual != null ? Math.min(kg, actual) : actual;
              reps = Math.max(low, Math.min(high, last.reps)); reason = 'last';
            }
            if (last.rir != null && last.rir < rir) {
              reps = Math.max(low, Math.min(reps ?? high, last.reps - 1)); reason = 'hard';
            } else if (canBuild && age <= 21 && !context.volleyballSoon && last.rir != null && last.rir >= rir + 2 && actual === kg && last.reps < high) {
              reps = Math.min(high, last.reps + 1); reason = 'easy';
            }
          }
        }
      }
      return prescribe(log, { kg, reps, reason });
    });
    return { ...exercise, logs, ...(review ? { painReview } : { painReview: undefined }) };
  });
  return { ...session, exercises };
}
