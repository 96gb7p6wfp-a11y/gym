import { PreviousPerformanceIndex } from './history-cache.ts';
import { getProgressionRecommendation, isOneRepMaxExercise, repRange } from './performance-insights.ts';
import { initialSetDraft } from './workout-reuse.ts';
import { adjustedWorkoutLoad, exerciseLoadIncrement } from './workout-input-steps.ts';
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
    const canBuild = context.dose === 'build' && !review && suggestion.kind !== 'quality';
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
        if (context.dose === 'lighter') {
          kg = lower(kg); reps = low; reason = 'lighter';
        } else if (old && (hard(old) || suggestion.kind === 'reduce')) {
          kg = lower(kg); reps = low; reason = 'hard';
        } else if (old && canBuild && suggestion.kind === 'load' && suggestion.kg != null && suggestion.kg <= 2000
          && suggestion.previous?.kg === old.kg) {
          kg = suggestion.kg; reps = low; reason = 'load';
        } else if (old && canBuild && suggestion.kind === 'reps') {
          reps = Math.min(high, (reps ?? low) + 1); reason = 'reps';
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
          } else {
            const changed = last.inputSources?.kg === 'manual' || last.coach && ['hard', 'last', 'easy'].includes(last.coach.reason);
            if (changed || kg == null || !old || last.coach?.reason === 'baseline') {
              kg = changed && last.inputSources?.kg !== 'manual' && kg != null && actual != null ? Math.min(kg, actual) : actual;
              reps = Math.max(low, Math.min(high, last.reps)); reason = 'last';
            }
            if (last.rir != null && last.rir < rir) {
              reps = Math.max(low, Math.min(reps ?? high, last.reps - 1)); reason = 'hard';
            } else if (canBuild && !context.volleyballSoon && last.rir != null && last.rir >= rir + 2 && actual === kg && last.reps < high) {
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
