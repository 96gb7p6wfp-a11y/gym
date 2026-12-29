import { PreviousPerformanceIndex, type HistoryTarget, type PreviousPerformance } from './history-cache.ts';
import { normalizeEquipmentLabel } from './exercise-identity.ts';
import { plannedRepetitions } from './workout-input-steps.ts';
import type { SetInputSources } from './set-autofill.ts';
import type { ReportSession } from './weekly-report.ts';

type ExerciseReference = HistoryTarget & { group?: string; target?: string; logs?: readonly { inputSources?: SetInputSources; originalSetIndex?: number }[] };
type PreviousLog = PreviousPerformance['log'];
// After removing unfinished work, the last remaining row may be set 3 at position 1.
export function nextSetIndex(logs: readonly { originalSetIndex?: number }[]) {
  const prior = logs.at(-1)?.originalSetIndex;
  return prior == null ? logs.length : Math.max(logs.length, prior + 1);
}

export interface PreviousSetReuse {
  date: string;
  patch: { kg?: number | null; reps?: number };
}

function suitableReps(exercise: ExerciseReference, log?: PreviousLog) {
  if (log?.reps == null || exercise.mode === 'timed') return null;
  if (exercise.prescribedDistanceM != null) return exercise.prescribedDistanceM;
  if (!exercise.target) return log.reps;
  const low = plannedRepetitions(exercise.target);
  if (low == null) return exercise.quantityUnit === 'm' && Number(exercise.target.match(/\d+/)?.[0]) === log.reps ? log.reps : null;
  const high = Number(exercise.target.match(/\d+\s*[–—-]\s*(\d+)/)?.[1] ?? low);
  return log.reps >= low && log.reps <= high ? log.reps : null;
}

/** A load remains useful even when the new prescription rules out the old reps. */
export function initialSetDraft(exercise: ExerciseReference, previous?: PreviousLog) {
  const unloaded = exercise.mode === 'bodyweight' && exercise.defaultKg === 0;
  const historicalReps = suitableReps(exercise, previous);
  const target = !exercise.measurement && !exercise.quantityUnit && exercise.mode !== 'timed'
    ? plannedRepetitions(exercise.target ?? '') : null;
  const kg = exercise.preparationOnly ? (exercise.defaultKg ?? 0) : unloaded ? 0
    : previous ? previous.kg : (exercise.defaultKg ?? null);
  const reps = exercise.prescribedDistanceM ?? historicalReps ?? target;
  const inputSources: SetInputSources = {};
  if (kg != null) inputSources.kg = exercise.preparationOnly || unloaded ? 'planned' : previous ? 'history' : 'default';
  if (reps != null) inputSources.reps = exercise.prescribedDistanceM != null || exercise.preparationOnly
    ? 'planned' : historicalReps != null ? 'history' : 'default';
  return { kg, reps, seconds: exercise.mode === 'timed' && exercise.group !== 'Sport' ? previous?.seconds ?? null : null,
    ...(Object.keys(inputSources).length ? { inputSources } : {}) };
}

/** Reuse is a draft for one set, never evidence that today's work was performed. */
export function reuseFromMatch(exercise: ExerciseReference, match: PreviousPerformance | null, sources?: SetInputSources): PreviousSetReuse | null {
  if (!match || exercise.mode === 'timed') return null;
  const reps = suitableReps(exercise, match.log);
  const patch: PreviousSetReuse['patch'] = {};
  if (!exercise.measurement && sources?.kg !== 'manual') patch.kg = exercise.mode === 'bodyweight' && exercise.defaultKg === 0 ? 0 : match.log.kg;
  if (reps != null && sources?.reps !== 'manual') patch.reps = reps;
  return Object.keys(patch).length ? { date: match.session.date, patch } : null;
}

export function previousSetReuse(exercise: ExerciseReference, setIndex: number, sessions: readonly ReportSession[], date: string, sessionId: string): PreviousSetReuse | null {
  const log = exercise.logs?.[setIndex];
  const match = new PreviousPerformanceIndex(sessions).find(exercise, date, sessionId, log?.originalSetIndex ?? setIndex);
  return reuseFromMatch(exercise, match, log?.inputSources);
}

/** Relabel only this workout. Replace generated suggestions for the old machine
 * without touching completed sets, legacy values or deliberate blanks. */
export function changeDraftEquipment(exercise: ReportSession['exercises'][number], label: string | undefined,
  previous: (target: HistoryTarget, index: number) => PreviousPerformance | null) {
  const next = { ...exercise, equipmentLabel: label };
  if (normalizeEquipmentLabel(label) === normalizeEquipmentLabel(exercise.equipmentLabel)) return next;
  next.logs = exercise.logs.map((log, index) => {
    if (log.done) return log;
    // The programme default may describe a different sled or weight stack.
    const reference = previous(next, log.originalSetIndex ?? index)?.log;
    const draft = initialSetDraft(next.mode === 'weight' && !next.preparationOnly && !reference
      ? { ...next, defaultKg: undefined } : next, reference);
    const updated = { ...log, inputSources: { ...log.inputSources } };
    for (const field of ['kg', 'reps'] as const) {
      const source = log.inputSources?.[field];
      if (source === 'manual' || source === 'planned' || (source == null && log[field] != null)) continue;
      updated[field] = draft[field];
      if (draft.inputSources?.[field]) updated.inputSources[field] = draft.inputSources[field];
      else delete updated.inputSources[field];
    }
    return updated;
  });
  return next;
}
