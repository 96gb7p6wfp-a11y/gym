import { v10Cooldown } from './v10-mobility.ts';
import type { MasterProgramSettings, MasterReadiness } from './volleyball-master-plan.ts';
import { CoachDateSchema } from './coach-schedule.ts';
import type { PlanDay } from './workout-customization';
import { findLibraryExercise } from './exercise-library.ts';
import type { V10Selection } from './v10-recovery';

export type PreWorkoutFeeling = 'normal' | 'tired' | 'poor';
/** Workout dose and the answer about feeling fit are independent. Continuing
 * the original after "Not quite" must not become a positive readiness report.
 */
export type PreWorkoutDecision = 'scheduled' | 'original' | 'lighter' | 'recovery' | 'rest';
export interface PreWorkoutChoice {
  fit: boolean;
  decision: PreWorkoutDecision;
  warmedUp: boolean;
  selection?: V10Selection;
  flags?: import('./adaptive-coach').ReadinessFlag[];
  adaptive?: boolean;
}
export const preWorkoutReadinessStatus = (feeling: PreWorkoutFeeling): MasterReadiness =>
  feeling === 'normal' ? 'green' : feeling === 'tired' ? 'yellow' : 'red';

/** A proposed response is pure until the explicit Start/Quick warm-up action.
 * The caller persists it only for today's date. Other dates can be previewed or
 * deliberately logged without rewriting the conditions recorded for that date.
 * Medical guidance and every unrelated setting are retained as supplied.
 */
export function withPreWorkoutReadiness<Profile extends { masterProgram?: MasterProgramSettings }>(
  profile: Profile, date: string, feeling: PreWorkoutFeeling | null,
): Profile {
  CoachDateSchema.parse(date);
  // A declined adjustment is not evidence of recovery.
  if (feeling === null) return profile;
  const settings = profile.masterProgram;
  if (!settings || date < settings.startDate) return profile;
  if (settings.revision === '9' || settings.revision === '10') {
    if (settings.dailyReadiness?.find(row => row.date === date)?.feeling === feeling) return profile;
    return { ...profile, masterProgram: { ...settings,
      dailyReadiness: [...(settings.dailyReadiness ?? []).filter(row => row.date !== date), { date, feeling }],
    } };
  }
  const status = preWorkoutReadinessStatus(feeling);
  if (settings.readiness?.find(row => row.date === date)?.status === status) return profile;
  return { ...profile, masterProgram: { ...settings,
    readiness: [...(settings.readiness ?? []).filter(row => row.date !== date), { date, status }],
  } };
}

/** New preflight safety applies to all plans, including older generic upper
 * sessions whose historical Red rule only supplied a note. It never edits the
 * saved week. Existing program resolvers handle their own Tired reductions.
 */
export function preWorkoutRecovery(plan: PlanDay): PlanDay {
  if (plan.kind === 'recovery') return plan;
  return { ...plan, name: 'Recovery — Comfortable Movement', kind: 'recovery', goal: 'recovery',
    minutes: 15, durationRange: '10–20 min · optional', exercises: [], warmup: [], cooldown: plan.programRevision === '10' ? v10Cooldown('recovery') : [],
    note: 'You chose recovery before starting. Comfortable movement or full rest is valid. Stop painful or unstable activity; seek assessment for concerning, persistent or worsening symptoms. No catch-up training is required.',
  };
}

export function reduceUnprogrammedWorkout(plan: PlanDay): PlanDay {
  if (plan.kind !== 'strength') return plan;
  const explosive = (exercise: PlanDay['exercises'][number]) => ['Power', 'Plyometric', 'Speed'].includes(findLibraryExercise(exercise)?.category ?? '')
    || /\b(?:jumps?|hops?|pogo|throws?|slams?|sprints?|agility|shuffle|reaction|bounds?)\b/i.test(exercise.name);
  const exercises = plan.exercises.filter(exercise => !explosive(exercise)).map(exercise => {
    const { superset: _pair, ...unpaired } = exercise;
    return { ...unpaired, sets: exercise.mode === 'weight' && exercise.sets >= 3 ? exercise.sets - 1 : exercise.sets,
      targetRpe: Math.min(exercise.targetRpe ?? 7, 7), targetRir: Math.max(exercise.targetRir ?? 3, 3) };
  });
  if (!exercises.length) return preWorkoutRecovery(plan);
  const originalSets = plan.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const remainingSets = exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
  const minutes = Math.max(10, Math.round(plan.minutes * remainingSets / Math.max(1, originalSets) / 5) * 5);
  return { ...plan, name: `Lighter — ${plan.name}`.slice(0, 80), exercises, minutes,
    durationRange: `About ${minutes} min · estimate`,
    warmup: plan.warmup?.filter(step => !/jump|pogo|throw|sprint/i.test(step.name)),
    note: `You chose lighter training: explosive work omitted and one set removed from longer weighted exercises. Keep comfortable controlled movement with more reserve. ${plan.note}`.slice(0, 500) };
}

export const readinessOptions = [
  ['energy', 'Low energy'], ['sleep', 'Poor sleep'], ['sore', 'Sore muscles'], ['stress', 'High stress'],
  ['practice', 'Hard PE / practice'], ['match', 'Recent match'], ['short', 'Short on time'], ['pain', 'Pain / instability'],
] as const;

/** The schedule resolver has already applied the phase and removed high impact
 * work once. Adjust the executable copy only, including its actual timer. */
export function adaptStrengthDose(plan: PlanDay, lighter: boolean, short: boolean, eliteWeek?: number): PlanDay {
  if (plan.kind !== 'strength' || (!lighter && !short)) return plan;
  const priority = eliteWeek != null
    ? ['bench', 'pullup', 'lat', 'row', 'cuff', 'cmj', 'hack', 'bulgarian', 'leg-curl', 'hip-thrust', 'incline-db', 'pulldown', 'cable-row', 'side-plank']
    : ['pullup', 'incline-a', 'row', 'cuff', 'wall-drive', 'cmj', 'hack', 'bulgarian', 'leg-curl',
      'soleus', 'incline-b', 'pulldown', 'pallof', 'leg-press', 'step-up', 'hip-thrust'];
  const essential = plan.exercises.filter(item => priority.some(id => item.key === 'master-v10-' + id));
  const rows = short ? (essential.length >= 3 ? essential : plan.exercises).filter(item => !item.optionalWork).slice(0, 6) : plan.exercises;
  const exercises = rows.map(({ superset: _pair, ...item }) => {
    const rest = lighter && item.rest ? Math.min(600, item.rest + 30) : item.rest;
    return { ...item, sets: short || lighter && eliteWeek === 1 ? Math.min(2, item.sets) : item.sets, rest,
      ...(lighter && item.rest ? { restRange: rest + ' sec' } : {}),
      ...(lighter && !item.preparationOnly && (item.targetRir != null || item.mode === 'weight')
        ? { targetRir: Math.max(item.targetRir ?? (10 - (item.targetRpe ?? 7)), 3), targetRpe: Math.min(item.targetRpe ?? 7, 7) } : {}) };
  });
  if (!exercises.length) return preWorkoutRecovery(plan);
  const minutes = Math.max(5, Math.round((exercises.reduce((sum, item) => sum + (item.rest + 40) * item.sets, 0) / 60 + 6) / 5) * 5);
  return { ...plan, exercises, minutes, durationRange: 'About ' + minutes + ' min', name: (short ? 'Short · ' + plan.name : plan.name).slice(0, 80),
    ...(lighter ? { note: 'Easy strength today. Leave at least three reps in reserve. Stop painful movements. No catch-up sets.' } : {}) };
}

/** Preparatory work, 1 minute to change stations, ~40 seconds of actual
 * movement per set (each side) and every prescribed inter-set rest. */
export function estimatedMinutes(plan: PlanDay): number {
  const working = plan.exercises.filter(item => !item.optionalWork);
  const seconds = working.reduce((time, item) => {
    const seconds = item.mode === 'timed' ? Number(item.target.match(/\d+/g)?.at(-1) ?? 40) : 40;
    const rest = item.superset?.restAfterRound ?? item.rest ?? 0;
    return time + seconds * (item.perSide ? 2 : 1) * item.sets + (item.sets - 1) * rest;
  }, 8 * 60 + Math.max(0, working.length - 1) * 60);
  return Math.ceil(seconds / 60);
}

/** Preserve the order, rest, intensity and first priority movements of an
 * already recovery-adjusted session. Never split paired exercises. */
export function fitWorkoutWindow(plan: PlanDay, minutes?: number): PlanDay {
  if (plan.kind !== 'strength' || !minutes || ![30, 45, 60].includes(minutes)) return plan;
  const exercises = plan.exercises.filter(item => !item.optionalWork).map(item => ({ ...item }));
  if (!exercises.length) return plan;
  const estimate = () => estimatedMinutes({ ...plan, exercises });
  while (estimate() > minutes) {
    // Drop a final round of lower-priority work before removing a movement.
    const extra = [...exercises].reverse().find(item => item.sets > 2 && !item.superset && !item.measurement);
    if (extra) { extra.sets--; continue; }
    const last = exercises.at(-1)!;
    const count = last.superset ? 2 : 1;
    if (exercises.length <= count) break;
    exercises.splice(-count);
  }
  const estimateMinutes = estimate();
  return { ...plan, exercises, minutes: Math.min(600, estimateMinutes), durationRange: 'About ' + estimateMinutes + ' min' };
}
