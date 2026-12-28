import { findLibraryExercise } from './exercise-library.ts';
import { getCalendarMatch, sundayForDate } from './coach-schedule.ts';
import { adjustedDuration, applyV9Clearance } from './volleyball-v9-plan.ts';
import { stabilityRoutine, v10Warmup } from './v10-mobility.ts';
import type { MasterProgramSettings } from './volleyball-master-plan';
import type { PlanDay, PlanExercise } from './workout-customization';

export const ELITE_PHASES = [
  ['1', 'Baseline · 3 RIR', 'Use comfortable loads. Record clean reps, effort and measured standing jump height.'],
  ['2', 'Build reps · 2–3 RIR', 'Add a controlled rep where earned. Hold external loads.'],
  ['3', 'Progressive overload · 2 RIR', 'Use the smallest available step after two complete, repeatable performances.'],
  ['4', 'Deload · 3 RIR', 'About a third fewer working sets. Keep jumps easy and omit box jumps.'],
  ['5', 'Return · 2 RIR', 'Restore the normal set count. Check the first set before adding weight.'],
  ['6', 'Strength & power · 2 RIR', 'Reset between jumps. Lift with fast intent and a controlled return.'],
  ['7', 'Final progression · 2 RIR', 'Protect fresh legs. Trim lower accessories and skip box jumps.'],
  ['8', 'Test & recover · 3 RIR', 'Repeat standing height and court touch with the same warm-up and reach protocol. No extra jump session.'],
] as const;
export const elitePhase = (week: number) => ELITE_PHASES[week - 1];

function lift(id: string, name: string, group: string, sets: number, target: string, rest: number,
  cue: string, options: Partial<PlanExercise> = {}): PlanExercise {
  const movement = findLibraryExercise(options.exerciseId ?? name);
  if (!movement) throw new Error('Missing programme exercise ' + name);
  return { key: 'master-v10-' + id, exerciseId: movement.id, name, group, sets, rest, target: target + (options.mode === 'timed' ? ' sec' : ' reps'),
    mode: 'weight', perSide: false, cue, ...(!options.jumpContactsPerRep && !options.targetRpe ? { targetRir: 2, targetRpe: 8 } : {}), ...options };
}
const bench = (target: string) => lift('bench', 'Barbell Bench Press', 'Chest', 3, target, 180,
  'Set the safeties or use a spotter. Keep feet planted. Lower under control. Log the bar and plates together.');
const incline = (target: string) => lift('incline-db', 'Incline Dumbbell Press', 'Chest', 3, target, 120,
  'Keep the same incline and weight convention each time. Keep wrists stacked over elbows.');
const pull = () => lift('pullup', 'Pull-up', 'Back', 3, '6–8', 120,
  'Start from a controlled hang. Pull without swinging. Log added weight only.', { mode: 'bodyweight' });
const lateral = (sets: number, target: string) => lift('lateral', 'Cable Lateral Raise', 'Shoulders', sets, target, 60,
  'Raise smoothly in a comfortable arc without shrugging or swinging.');
const rope = () => lift('rope', 'Rope Triceps Pushdown', 'Arms', 2, '10–15', 60,
  'Use a rope attachment. Keep your elbows still and control the return.', { exerciseId: 'triceps' });
const hips = (sets: number, target: string, rest: number) => lift('hip-thrust', 'Hip Thrust Machine', 'Glutes', sets, target, rest,
  'Drive through your feet. Stop at hip extension without arching your back.');
const jump = { mode: 'bodyweight', jumpContactsPerRep: 1, defaultKg: 0 } as const;
const gym = (base: PlanDay, name: string, minutes: number, note: string, exercises: PlanExercise[]): PlanDay =>
  ({ ...base, name, minutes, note, exercises, goal: base.goal === 'power' ? 'strength' : base.goal });

/** Reuse the practice calendar, preparation flow and equipment identities. */
export function eliteWeek(base: PlanDay[]): PlanDay[] {
  const [upper, practice, lower, second, friday, recovery, sunday] = base;
  const monday = gym(upper, 'Upper strength', 65, 'Build pressing and pulling strength. Check recovery after Sunday competition.', [
    bench('5–6'), pull(), incline('8–10'),
    lift('row', 'Chest-Supported Row', 'Back', 3, '8–10', 120, 'Keep your chest supported. Pull without lifting your ribs.'),
    lateral(3, '12–15'), rope(),
    lift('cuff', 'Cable External Rotation', 'Shoulder control', 2, '12–15', 60,
      'Use light resistance. Turn the forearm out without turning your trunk.', { perSide: true, targetRpe: 6 }),
  ]);
  const wednesday = gym(lower, 'Vertical jump + lower strength', 65, 'Jump first on fresh legs, with space to land. End jumping if height, speed or control falls.', [
    lift('cmj', 'Countermovement Jump', 'Jump', 3, '3', 120, 'Dip and jump from standing. Reset after a quiet, stable landing. Record only measured jump height.', { ...jump, measurement: 'height' }),
    lift('box', 'Low Box Jump', 'Jump', 2, '3', 120, 'Use a low, stable box with clear space. Land softly. Step down one foot at a time. Box height is not jump height.', { ...jump, exerciseId: 'box-jump', optionalWork: true }),
    lift('hack', 'Hack Squat', 'Quads', 3, '4–6', 180, 'Use the same sled. Keep tripod pressure, control depth and drive up smoothly.'),
    hips(3, '6–8', 150),
    lift('bulgarian', 'Bulgarian Split Squat', 'Single-leg strength', 2, '6–8', 120, 'Hold a stable support. Start on the weaker side and match controlled reps.', { perSide: true }),
    lift('leg-curl', 'Seated Leg Curl', 'Hamstrings', 2, '10–12', 90, 'Align your knee with the pivot. Use the same seated machine and pad setting.'),
    lift('calf', 'Standing Calf Raise', 'Calves', 2, '10–12', 90, 'Use support. Rise and lower slowly. Stop for tendon or ankle discomfort.'),
    lift('pallof', 'Pallof Press', 'Core', 2, '10', 60, 'Resist the cable without twisting. Exhale as you reach forward.', { perSide: true, targetRpe: 7 }),
  ]);
  const thursday = gym(second, 'Upper hypertrophy + stability', 55, 'Controlled reps. Keep the hitting shoulder fresh for practice.', [
    incline('8–12'),
    lift('pulldown', 'Neutral-Grip Lat Pulldown', 'Back', 3, '8–12', 120, 'Use parallel handles. Pull elbows towards your sides without leaning back.'),
    lift('cable-row', 'Seated Cable Row', 'Back', 3, '10–12', 90, 'Keep your torso steady. Draw the handle towards your lower ribs.'),
    lateral(3, '12–20'),
    lift('rear', 'Reverse Pec Deck', 'Shoulders', 2, '12–15', 60, 'Support the chest. Reach out without shrugging.'),
    lift('hammer', 'Hammer Curl', 'Arms', 2, '10–12', 60, 'Hold dumbbells with thumbs up. Keep elbows steady.'),
    rope(),
    lift('side-plank', 'Side Plank', 'Core', 2, '30', 45, 'Stack your shoulder over your elbow. Breathe freely and switch sides. Use bent knees if needed.', { mode: 'timed', perSide: true, targetRpe: 7 }),
  ]);
  const easy: PlanDay = { ...recovery, name: 'Rest or stability', minutes: 10, durationRange: 'Optional · 8–12 min', cooldown: stabilityRoutine() };
  return [monday, practice, wednesday, thursday, friday, easy, sunday.kind === 'sport' ? {
    ...sunday, note: 'Match day. Record actual minutes, exertion and any known jump contacts. Leave gym work out.',
  } : {
    ...easy, programSessionId: 'v12-sunday-rest', name: 'Sunday recovery', cooldown: stabilityRoutine(),
  }];
}

export function eliteDose(day: PlanDay, week: number | null): PlanDay {
  if (day.kind !== 'strength' || !week) return day;
  const [, title, advice] = elitePhase(week);
  const reduce = week === 4 || week === 8;
  const lower = day.programSessionId === 'v10-lower-a';
  const keepBox = !reduce && week !== 7;
  const exercises = day.exercises.filter(item => keepBox || item.key !== 'master-v10-box').map(item => {
    const test = week === 8 && item.measurement;
    const jump = item.jumpContactsPerRep;
    const trim = lower && week === 7 && ['master-v10-hip-thrust', 'master-v10-leg-curl'].includes(item.key);
    const sets = test ? item.measurement === 'height' ? 3 : 2 : reduce
      ? Math.max(1, Math.round(item.sets * (week === 4 ? .65 : .5))) : trim ? Math.max(1, item.sets - 1) : item.sets;
    const reserve = week === 1 || reduce ? 3 : 2;
    return { ...item, sets, ...(test ? { target: '1 rep' } : week === 4 && jump ? { target: '2 reps' } : {}),
      ...(item.targetRir != null && !item.preparationOnly ? { targetRir: reserve, targetRpe: 10 - reserve } : {}) };
  });
  // Round the whole day's volume, keeping low-fatigue stability work when
  // individually rounding two-set exercises would make the deload too deep.
  if (week === 4) {
    const count = (rows: PlanExercise[]) => rows.reduce((n, item) => n + (item.optionalWork ? 0 : item.sets), 0);
    let remaining = Math.round(count(day.exercises) * .65) - count(exercises);
    for (const item of [...exercises].reverse()) {
      if (remaining <= 0) break;
      if (!item.optionalWork && !item.jumpContactsPerRep && item.sets < day.exercises.find(ex => ex.key === item.key)!.sets) {
        item.sets++; remaining--;
      }
    }
  }
  return adjustedDuration(day, { ...day, exercises, note: ('Week ' + week + ' · ' + title + '. ' + advice + ' ' + day.note).slice(0, 500) });
}

export interface EliteChoice { key: string; label: string; selected: boolean }
export function selectEliteWork(day: PlanDay, settings: MasterProgramSettings, date: string, week: number | null,
  selection: Record<string, number>, ready: boolean) {
  const choices: EliteChoice[] = [];
  if (!settings.eliteV12 || day.kind !== 'strength') return { plan: day, choices };
  const offer = (key: string, label: string) => {
    const selected = selection[key] === 1;
    choices.push({ key, label, selected });
    return selected;
  };
  const monday = day.programSessionId === 'v10-upper-a';
  const lower = day.programSessionId === 'v10-lower-a';
  const heavy = settings.clearance?.heavyLifting === 'cleared';
  const match = getCalendarMatch(settings, sundayForDate(date)).scheduled;
  let plan = day;
  if (monday && new Date(date).getUTCDay() === 1 && ready && heavy && !match && !day.customizedForProgram &&
      offer('fullBody', 'Replace upper day with full body')) {
    const warmup = [...v10Warmup('lower').filter(step => !/-(ramp|landing)$/.test(step.key)), ...v10Warmup('upper').slice(1)];
    const rows = [lift('leg-press', 'Leg Press', 'Quads', 3, '5–6', 180, 'Keep hips supported. Use a comfortable depth.'),
      hips(2, '8', 150), bench('6–8'), pull(), lateral(2, '12–15')];
    for (const row of rows) {
      const current = day.exercises.find(item => item.key === row.key && item.exerciseId === row.exerciseId && item.name === row.name);
      if (current?.equipmentLabel) row.equipmentLabel = current.equipmentLabel;
      if (current?.loadIncrementKg) row.loadIncrementKg = current.loadIncrementKg;
    }
    plan = eliteDose(gym({ ...day, warmup, cooldown: [...(day.cooldown ?? []), ...stabilityRoutine().filter(step => step.key.endsWith('hipFlexor'))] },  'Full body · Monday replacement', 50, 'Finish fresh enough for practice. No second upper workout.', rows), week);
  }
  const exercises = plan.exercises.map(item => {
    if (item.preparationOnly) return item;
    if (monday && item.exerciseId === 'pull-up' && heavy && offer('pulldown', 'Use lat pulldown instead of pull-ups')) {
      return lift('lat', 'Lat Pulldown', 'Back', item.sets, '6–8', 120, 'Keep your ribs steady. Pull elbows down without swinging.',
        { targetRir: item.targetRir, targetRpe: item.targetRpe });
    }
    if (lower && ready && heavy && item.exerciseId === 'hip-thrust-machine' && week !== 4 && week !== 8 &&
      offer('hinge', 'Use dumbbell RDL instead · only if assessed and pain-free')) {
      return lift('db-rdl', 'Dumbbell Romanian Deadlift', 'Hamstrings', item.sets, '6–8', 150,
        'Rehearse unloaded first. Keep weights close and stop before losing trunk control. Stop for any discomfort.', { targetRir: item.targetRir, targetRpe: item.targetRpe });
    }
    if (lower && ready && settings.clearance?.impact === 'cleared' && item.key === 'master-v10-box' && item.optionalWork &&
      offer('box', 'Low box jump · 2 × 3 only with a safe box and fresh legs')) return { ...item, optionalWork: false };
    return item;
  });
  if (!choices.some(item => item.selected)) return { plan: day, choices };
  return { plan: applyV9Clearance({ ...plan, exercises }, settings.clearance), choices };
}
