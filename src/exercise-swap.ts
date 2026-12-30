import { findLibraryExercise, type LibraryExercise } from './exercise-library.ts';
import type { EditableSession, PlanExercise } from './workout-customization.ts';

export function remainingSwapSets(exercise: EditableSession['exercises'][number]) {
  return exercise.logs.filter(log => !log.done && !log.skipped).length;
}

export function protectedSession(session: EditableSession) {
  const context = session.coaching;
  return !!(context?.dose === 'lighter' || context?.matchSoon || context?.volleyballSoon || context?.flags?.includes('short'));
}

function workSeconds(row: PlanExercise) {
  const amount = Math.max(...(row.target.match(/\d+/g) ?? []).map(Number), 1);
  const seconds = row.mode === 'timed' ? amount * (/min/i.test(row.target) ? 60 : 1)
    : row.quantityUnit ? Math.max(15, amount) : Math.max(30, amount * 4);
  return seconds * (row.perSide ? 2 : 1);
}
function blockSeconds(row: PlanExercise, sets: number) {
  return sets * workSeconds(row) + Math.max(0, sets - 1) * row.rest;
}

/** One setup minute per exercise, work plus rests between sets. Never change a saved budget. */
export function estimateWorkoutMinutes(rows: PlanExercise[]) {
  let seconds = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], next = rows[i + 1], pair = row.superset;
    if (pair?.order === 1 && next?.superset?.id === pair.id && next.superset.order === 2) {
      const rounds = Math.min(row.sets, next.sets, pair.rounds ?? Infinity);
      seconds += 120 + row.sets * workSeconds(row) + next.sets * workSeconds(next)
        + Math.max(0, rounds - 1) * pair.restAfterRound + 15 * rounds
        + (row.sets - rounds) * row.rest + (next.sets - rounds) * next.rest;
      i++;
    } else seconds += 60 + blockSeconds(row, row.sets);
  }
  return Math.min(600, Math.max(1, Math.ceil(seconds / 60) || 1));
}

function family(item: LibraryExercise) {
  return ['Strength', 'Hypertrophy'].includes(item.category) ? 'resistance' : item.category;
}

/** The review and the mutation must use the same prescription, including after a partial completion. */
export function reviewSwap(original: PlanExercise, candidate: PlanExercise, remaining = original.sets, protect = false) {
  const source = findLibraryExercise(original);
  const destination = findLibraryExercise(candidate);
  const resistance = destination && family(destination) === 'resistance';
  const related = source && destination && family(source) === family(destination)
    && source.muscles.some(muscle => destination.muscles.includes(muscle))
    && (source.movement === destination.movement || source.substitutions.includes(destination.id));
  const sameUnits = (original.mode === 'timed') === (candidate.mode === 'timed')
    && original.measurement === candidate.measurement && original.quantityUnit === candidate.quantityUnit;
  const compatible = related && sameUnits;
  const keepEffort = compatible || resistance;
  const notes: string[] = [];
  let blocked = '';
  if (!compatible) {
    if (protect) blocked = 'This changes the training goal or tracking method. Choose a closer match for this reduced session.';
    else notes.push('Different movement goal or units. Review the new target before replacing.');
  }
  if (protect && (candidate.jumpContactsPerRep ?? 0) > (original.jumpContactsPerRep ?? 0)) {
    blocked = 'This would add jump contacts. Choose a lower-impact movement today.';
  }
  if (protect && destination?.difficulty === 'Advanced' && source?.difficulty !== 'Advanced') {
    blocked = 'Choose a less technical variation for this reduced session.';
  }
  const next: PlanExercise = {
    ...candidate, defaultKg: null,
    target: compatible ? original.target : candidate.target,
    rest: Math.max(original.rest, candidate.rest),
    ...(original.rest >= candidate.rest && original.restRange ? { restRange: original.restRange } : {}),
    ...(keepEffort && original.targetRir != null ? { targetRir: original.targetRir } : {}),
    ...(keepEffort && original.targetRpe != null ? { targetRpe: original.targetRpe } : {}),
    ...(compatible && original.prescribedDistanceM ? { prescribedDistanceM: original.prescribedDistanceM } : {}),
    ...(original.section ? { section: original.section } : {}),
    ...(original.optionalWork ? { optionalWork: true } : {}),
    ...(original.preparationOnly ? { preparationOnly: true } : {}),
    ...(compatible && original.benefit ? { benefit: original.benefit } : {}),
  };
  if (candidate.rest > original.rest) notes.push('This movement calls for longer rests.');
  if (candidate.perSide && !original.perSide) notes.push('Work both sides for each set.');
  // Budget against the actual unfinished block. Never squeeze recovery to fit extra work.
  const budget = blockSeconds(original, remaining);
  let count = remaining;
  while ((protect || compatible) && count > 1 && blockSeconds(next, count) > budget) count--;
  if (count < remaining) notes.push('Fewer sets keep the work within the original time estimate.');
  if (blockSeconds(next, count) > budget) {
    if (protect) blocked = 'Even one set would exceed the remaining time estimate. Choose a shorter movement.';
    else notes.push('This change needs more time than the original estimate.');
  }
  if (original.superset || /complex pair/i.test(original.group)) notes.push('The original pair will be unlinked.');
  if (next.mode === 'weight') {
    notes.push(/dumbbell/i.test(next.name) ? 'Check kg per hand. No weight transfers from the old lift.'
      : 'Check the new load. Only this movement’s own history can suggest a weight.');
  } else if (original.mode === 'weight') notes.push('The previous weight will be cleared.');
  next.sets = Math.min(20, count);
  return { next, count, notes, blocked, seconds: blockSeconds(next, count) };
}
