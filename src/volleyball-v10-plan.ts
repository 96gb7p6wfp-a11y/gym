import { dayChange, nearMatch } from './athlete-calendar.ts';
import { eliteDose, eliteWeek } from './elite-program.ts';
import { findLibraryExercise } from './exercise-library.ts';
import { getCalendarMatch, getCoachReadinessStatus, sundayForDate } from './coach-schedule.ts';
import { applyV9Clearance, applyV9Readiness, adjustedDuration } from './volleyball-v9-plan.ts';
import { v10Warmup, v10Cooldown } from './v10-mobility.ts';
import type { PlanDay, PlanExercise } from './workout-customization';
import type { MasterProgramSettings, MasterReadiness } from './volleyball-master-plan';

export const V10_PHASES = [
  ['1–2', 'Technique & baseline', 'Find repeatable loads. Record clean reps and actual jump measurements.'],
  ['3–4', 'Gradual overload', 'Build reps before adding the smallest available load.'],
  ['5', 'Recovery', 'Reduce volume and keep at least three reps in reserve.'],
  ['6–7', 'Strength & power', 'Return to quality working sets. Stop explosive work as soon as speed or control drops.'],
  ['8', 'Reassessment', 'Repeat measured standing jumps and court touches under the same conditions. Compare clean sets on the same machines in Progress.'],
] as const;
export function v10Phase(week: number) {
  return V10_PHASES[week <= 2 ? 0 : week <= 4 ? 1 : week === 5 ? 2 : week <= 7 ? 3 : 4];
}

function exercise(key: string, name: string, group: string, sets: number, reps: string, rest: number,
  cue: string, options: Partial<PlanExercise> = {}): PlanExercise {
  const movement = findLibraryExercise(options.exerciseId ?? name);
  return { key: 'master-v10-' + key, name, group, sets, rest, mode: 'weight', perSide: false,
    target: /^\d+(?:–\d+)?$/.test(reps) ? reps + ' reps' : reps, cue,
    ...(rest >= 120 ? { restRange: '120–180 sec' } : rest ? { restRange: '60–90 sec' } : {}),
    ...(!options.targetRpe && !options.mode && group !== 'Power' ? { targetRir: 2, targetRpe: 8 } : {}),
    ...options, ...(movement ? { exerciseId: movement.id } : {}) };
}
const body = { mode: 'bodyweight' as const };
const side = { perSide: true };
const singleLeg = 'Use a stable support. Start with the weaker leg and match controlled reps and load.';
const calf = 'Rise and lower slowly through a comfortable range. Stop if symptoms increase.';
const quality = 'Reset fully. Stop if speed, height or control declines.';
const row = () => exercise('row', 'Chest-Supported Row', 'Back', 3, '8–12', 120, 'Keep the chest supported and lower under control.');
const lateral = () => exercise('lateral', 'Cable Lateral Raise', 'Shoulders', 3, '12–20', 75, 'Raise smoothly without swinging or shrugging.');
const pushdown = () => exercise('pushdown', 'Triceps Pushdown', 'Arms', 2, '10–15', 75, 'Keep elbows steady and avoid leaning into the cable.');
const hipThrust = (sets: number, reps: string) => exercise('hip-thrust', 'Hip Thrust Machine', 'Glutes', sets, reps, 150, 'Extend through the hips without arching the back.');
const curl = (sets: number, reps: string) => exercise('leg-curl', 'Leg Curl', 'Hamstrings', sets, reps, 90, 'Use the same machine and pad setting. Control the return.');
function gym(id: string, name: string, goal: PlanDay['goal'], minutes: number, prep: 'upper' | 'lower' | 'jump', note: string, exercises: PlanExercise[]): PlanDay {
  return { programRevision: '10', programSessionId: 'v10-' + id, name, kind: 'strength', goal, minutes,
    note: note + ' Leave 1–2 clean reps in reserve. Stop painful work and avoid grinding.',
    warmup: v10Warmup(prep), cooldown: v10Cooldown(prep), exercises };
}
function sport(id: string, name: string, note: string): PlanDay {
  const match = id === 'match';
  return { programRevision: '10', programSessionId: 'v10-' + id, name, kind: 'sport', goal: 'sport',
    minutes: match ? 90 : 120, ...(match ? { durationRange: 'Log actual duration' } : { startTime: '20:00', durationRange: '20:00–22:00' }),
    note, warmup: v10Warmup('court'), cooldown: v10Cooldown('court'),
    exercises: [exercise(match ? 'match' : 'volleyball', match ? 'Volleyball match' : 'Volleyball practice', 'Sport', 1, 'Log actual min', 0,
      'Record actual duration and perceived intensity after play.', { mode: 'timed' })] };
}
export function v10Recovery(): PlanDay {
  return { programRevision: '10', programSessionId: 'v10-recovery', name: 'Recovery & mobility', kind: 'recovery',
    goal: 'recovery', minutes: 12, durationRange: 'Optional · 10–15 min', exercises: [], warmup: [], cooldown: v10Cooldown('recovery'),
    note: 'Full rest, a comfortable walk or gentle mobility, foot stability and breathing. Keep any match preparation light. No catch-up work.' };
}

// Apply the same optional menu to a fresh template and a cloned, saved V10 week.
// Never rewrite a saved day, duplicate a substitution or re-add a removed anchor.
function offerPerformanceWork(week: PlanDay[]): PlanDay[] {
  for (const day of week) {
    if (day.programRevision !== '10' || day.customizedForProgram) continue;
    const insert = (before: string, additions: PlanExercise[]) => {
      const index = day.exercises.findIndex(item => item.key === 'master-v10-' + before);
      if (index < 0) return;
      const absent = additions.filter(extra => !day.exercises.some(item =>
        item.key === extra.key || item.exerciseId === extra.exerciseId || item.name === extra.name));
      day.exercises.splice(index, 0, ...absent.slice(0, Math.max(0, 40 - day.exercises.length)));
    };
    if (day.programSessionId === 'v10-lower-a') {
      insert('cmj', [exercise('pogo', 'Pogo Jump', 'Reactive', 2, '10', 120,
        'Use small two-foot bounces with quick, quiet contacts. Start with one set. Only try two if comfortable through the next morning. Stop for calf or Achilles symptoms or slower contacts.',
        { ...body, jumpContactsPerRep: 1, optionalWork: true })]);
    }
    if (day.programSessionId === 'v10-lower-b') {
      insert('copenhagen', [
        exercise('calf-hold', 'Standing Calf Isometric Hold', 'Calves', 2, '30 sec', 90,
          'Use support. Rise onto both forefeet and hold at a comfortable height. Breathe freely and stop for pain.',
          { mode: 'timed', targetRpe: 6, optionalWork: true }),
        exercise('split-hold', 'Split-Squat Isometric', 'Single-leg stability', 2, '20 sec', 60,
          'Hold a stable support. Keep the front foot planted and hold a comfortable depth. Breathe, then switch sides. Match time without straining.',
          { ...side, mode: 'timed', targetRpe: 6, optionalWork: true }),
      ]);
    }
    const court = day.extraSession;
    if (court?.programSessionId !== 'v10-approach-technique' || court.customizedForProgram) continue;
    for (const item of court.exercises) {
      if (!item.optionalWork || item.sets !== 2) continue;
      if (item.key === 'master-v10-touch' && item.exerciseId === 'approach-jump' && item.target === '1 reps') {
        item.sets = 3;
        item.target = '2 reps';
      }
      if (item.key === 'master-v10-court-acceleration' && item.exerciseId === 'acceleration-sprint-5m' && item.target === '5 m') item.sets = 3;
    }
  }
  return week;
}

export function createV10VolleyballMasterPlan(matchWeek = false): PlanDay[] {
  const tuesday = sport('tuesday-volleyball', 'Volleyball + optional technique', 'Practice 20:00–22:00. Skip extra jumping when practice already covers it. Log actual minutes and effort.');
  tuesday.extraSession = {
    programRevision: '10', programSessionId: 'v10-approach-technique', name: 'Optional approach technique', kind: 'strength',
    goal: 'mobility', minutes: 10, durationRange: 'Optional · 10 min', warmup: v10Warmup('court'), cooldown: v10Cooldown('court'),
    note: 'On a clear, suitable court only. Coordinate the penultimate step, arm swing and take-off. Omit acceleration without clear run-out. Skip extra jumps if practice includes extensive jumping.',
    exercises: [
      exercise('rhythm', 'Three-Step Approach Rhythm', 'Technique', 2, '3', 60, 'Rehearse your usual rhythm on court, staying low into the penultimate step.', { ...body, exerciseId: 'slow-approach-rhythm' }),
      exercise('plant', 'Penultimate Step Drill', 'Technique', 2, '2', 60, 'Link a smooth long step to a quick plant. Swing both arms through together without jumping.', { ...body, exerciseId: 'penultimate-step' }),
      exercise('touch', 'Approach Jump', 'Jump', 3, '2', 150, 'Court only. Skip when practice has many jumps. Log touch only if measured. ' + quality,
        { ...body, jumpContactsPerRep: 1, measurement: 'touch', optionalWork: true }),
      exercise('court-acceleration', '5 m Acceleration', 'Speed', 3, '5 m', 150, 'Only on a suitable court with clear braking space. Omit indoors at the gym.',
        { ...body, exerciseId: 'acceleration-sprint-5m', quantityUnit: 'm', prescribedDistanceM: 5, optionalWork: true }),
    ],
  };
  return offerPerformanceWork([
    gym('upper-a', 'Upper A — Spike Power + Strength', 'power', 75, 'upper', 'Fast overhead work followed by controlled strength. After a match, check shoulder recovery before throwing.', [
      exercise('spike', 'Medicine Ball Spike Slam', 'Power', 3, '3', 150, 'Use a light slam ball overhead with both hands on an approved floor. ' + quality),
      exercise('pullup', 'Pull-up', 'Back', 3, '5–8', 150, 'Log added load only. For assistance, swap to Assisted Pull-up and note the assistance separately.', body),
      exercise('incline-a', 'Incline Machine Press', 'Chest', 3, '6–10', 150, 'Keep the upper back supported. Use the same angle and machine each time.'),
      row(),
      exercise('shoulder-press', 'Single-Arm DB Shoulder Press', 'Shoulders', 2, '8–10', 120, 'Sit with back support. Keep the trunk steady and use a comfortable range.', { ...side, exerciseId: 'single-arm-neutral-db-press' }),
      lateral(),
      exercise('cuff', 'Cable External Rotation', 'Shoulder control', 2, '12–15', 60, 'Use light resistance. Keep elbow steady and avoid turning the trunk.', { ...side, targetRpe: 6 }),
      exercise('curl', 'Dumbbell Biceps Curl', 'Arms', 2, '8–12', 75, 'Keep the upper arms still. Lower slowly.'),
      pushdown(),
    ]),
    tuesday,
    gym('lower-a', 'Lower A — Vertical Jump + Strength', 'jump', 75, 'jump', 'Check recovery after practice. Keep the drill stationary. Jump while fresh, before lifting.', [
      exercise('wall-drive', 'Wall Drive Drill', 'Speed', 2, '5', 120, 'Brace both hands on a stable wall. Lean from the ankles and drive one knee up without travelling. Reset each rep.', { ...body, ...side }),
      exercise('cmj', 'Countermovement Jump', 'Jump', 4, '2', 150, 'Start standing. Dip and jump straight up, land quietly. Record only measured height. ' + quality, { ...body, measurement: 'height', jumpContactsPerRep: 1 }),
      exercise('hack', 'Hack Squat', 'Quads', 3, '4–6', 180, 'Maintain tripod foot pressure. Lower under control, drive up smoothly and leave two reps.'),
      exercise('bulgarian', 'Bulgarian Split Squat', 'Single-leg strength', 3, '6–8', 150, singleLeg, side),
      curl(3, '8–12'), hipThrust(2, '8–10'),
      exercise('soleus', 'Seated Calf Raise', 'Calves', 2, '10–15', 90, calf),
      exercise('dead-bug', 'Dead Bug', 'Core', 2, '6–8', 60, 'Exhale slowly as opposite limbs extend. Shorten the range if the back lifts or feels uncomfortable.', { ...body, ...side }),
    ]),
    gym('upper-b', 'Upper B — Athletic Physique + Agility', 'hypertrophy', 80, 'upper', 'React in place. Skip throws without an approved area. Preserve shoulder quality for Friday.', [
      exercise('reaction', 'Split-Step Reaction Drill', 'Speed', 3, '4 reactions', 120, 'Stay stationary. Respond to each cue with a small split step and weight shift, then reset. No chase or cut.', body),
      exercise('rotation', 'Medicine-Ball Rotational Wall Throw', 'Power', 3, '3', 150, 'Only in an approved throwing area. Use a light ball, turn through the hips and feet without forcing trunk rotation. ' + quality, { ...side, exerciseId: 'rotational-throw' }),
      exercise('incline-b', 'Low-Incline Machine Press', 'Chest', 3, '8–12', 150, 'Use a consistent low incline and a comfortable pressing range.', { exerciseId: 'incline-machine-press' }),
      exercise('pulldown', 'Lat Pulldown', 'Back', 3, '8–12', 120, 'Pull smoothly without swinging back.'),
      { ...row(), sets: 2 },
      exercise('fly', 'Cable Chest Fly', 'Chest', 2, '12–15', 75, 'Keep elbows soft and avoid a forced stretch.'),
      lateral(),
      exercise('rear', 'Reverse Pec Deck', 'Shoulders', 2, '12–15', 75, 'Keep the chest supported without shrugging.'),
      exercise('plus', 'Push-Up Plus', 'Shoulder control', 2, '10–12', 75, 'Reach through the shoulders at the top. Use an incline if needed.', { ...body, targetRpe: 6 }),
      exercise('hammer', 'Hammer Curl', 'Arms', 2, '10–15', 75, 'Neutral grip and steady elbows.'),
      pushdown(),
    ]),
    sport('friday-sport', 'School PE + Volleyball', 'Log PE separately in Extra activity and volleyball here. Record actual duration and intensity for each. Practice 20:00–22:00. No additional gym work.'),
    v10Recovery(),
    matchWeek ? sport('match', 'Volleyball Match', 'Match replaces Lower B. Record actual minutes and exertion. No additional gym work.')
      : gym('lower-b', 'Lower B — Strength and Stability', 'strength', 60, 'lower', 'Only if recovered after PE and practice. Choose recovery or rest if still fatigued or sore.', [
        exercise('leg-press', 'Leg Press', 'Quads', 3, '6–10', 150, 'Keep hips supported and use a controlled depth.'),
        exercise('step-up', 'Low Step-up', 'Single-leg strength', 2, '8', 120, 'Use a stable low step. ' + singleLeg, { ...side, exerciseId: 'step-up' }),
        hipThrust(3, '6–10'), curl(2, '10–12'),
        exercise('calf', 'Standing Calf Raise', 'Calves', 2, '8–12', 90, calf),
        exercise('tibialis', 'Tibialis Raise', 'Lower leg', 2, '15–20', 60, 'Lift the toes with heels planted. Lower slowly.', body),
        exercise('copenhagen', 'Copenhagen Plank', 'Core', 2, '20 sec', 60, 'Support the top knee on a bench for a shorter lever. Breathe and stop if painful.', { ...side, mode: 'timed', targetRpe: 7 }),
        exercise('pallof', 'Pallof Press', 'Core', 2, '10', 60, 'Use a light cable, resist rotation and exhale as the hands press forward.', { ...side, targetRpe: 7 }),
      ]),
  ]);
}

/** Keep the calendar and exercise keys of V10. Only the new template changes. */
export function createV11VolleyballMasterPlan(matchWeek = false): PlanDay[] {
  const week = createV10VolleyballMasterPlan();
  const [upper, practice, lower, secondUpper, , , secondLower] = week;
  const bank = new Map(week.flatMap(day => day.exercises.map(item => [item.key.slice('master-v10-'.length), item] as const)));
  function prescribe(day: PlanDay, name: string, minutes: number, note: string, rows: [string, number][]) {
    day.name = name;
    day.minutes = minutes;
    day.note = note + ' Stop painful work. Leave two clean reps on main lifts and avoid grinding.';
    day.exercises = rows.map(([key, sets]) => {
      const exercise = { ...bank.get(key)!, sets };
      if (key === 'pullup') Object.assign(exercise, { targetRir: 2, targetRpe: 8 });
      if (['tibialis', 'dead-bug'].includes(key)) exercise.targetRpe = 6;
      if (key === 'hack') exercise.cue = 'Keep three points of foot contact. Lower under control, drive up smoothly.';
      if (key === 'cmj') exercise.cue = 'Jump only when fresh. Land quietly and hold the landing. Stop at any loss of height or control. Measure only if possible.';
      return exercise;
    });
  }
  prescribe(upper, 'Upper A — Strength + shoulder control', 60, 'Priority session. Check shoulder recovery after matches.', [
    ['pullup', 3], ['incline-a', 3], ['row', 3], ['shoulder-press', 2], ['lateral', 2], ['cuff', 2], ['curl', 2], ['pushdown', 2],
  ]);
  const court = practice.extraSession!;
  court.note = 'Clear court only. Rehearse approach rhythm and arm swing. Skip extra jumping when practice already covers it. Leave space to brake.';
  court.exercises.push({ ...bank.get('reaction')!, sets: 2, target: '3 reactions', perSide: true,
    cue: 'Court only. React to a partner, shuffle one step and stop quietly over a stable foot. Alternate sides. Skip without space.' });
  prescribe(lower, 'Lower A — Vertical jump + strength', 65, 'Priority session. Skip jumps after heavy practice. Rest fully between efforts.', [
    ['wall-drive', 2], ['cmj', 3], ['hack', 3], ['bulgarian', 2], ['leg-curl', 2], ['hip-thrust', 2], ['soleus', 2], ['calf', 2], ['dead-bug', 2],
  ]);
  prescribe(secondUpper, 'Upper B — Physique + trunk control', 60, 'Keep shoulders fresh for Friday. Use the short session in busy weeks.', [
    ['incline-b', 2], ['pulldown', 3], ['row', 2], ['pallof', 2], ['lateral', 3], ['rear', 2], ['plus', 2], ['hammer', 2], ['pushdown', 2],
  ]);
  prescribe(secondLower, 'Lower B — Supplemental strength', 45, 'Only if recovered and match-free. Use short-lever holds with support.', [
    ['leg-press', 3], ['step-up', 2], ['hip-thrust', 2], ['leg-curl', 2], ['tibialis', 2], ['calf-hold', 2], ['split-hold', 2], ['copenhagen', 2],
  ]);
  if (matchWeek) week[6] = createV10VolleyballMasterPlan(true)[6];
  return week;
}

export function createV12VolleyballMasterPlan(matchWeek = false): PlanDay[] {
  return eliteWeek(createV10VolleyballMasterPlan(matchWeek));
}

export function v10Readiness(day: PlanDay, status?: MasterReadiness): PlanDay {
  if (day.kind !== 'strength' || !status || status === 'green') return day;
  if (status === 'red' || day.programSessionId === 'v10-lower-b') {
    return { ...v10Recovery(), name: 'Modified — Recovery', programSessionId: day.programSessionId,
      note: 'Recovery recommended. Rest or move comfortably. Stop painful movements and seek professional guidance for persistent or worsening symptoms.' };
  }
  return applyV9Readiness(day, status);
}

function phaseDose(day: PlanDay, week: number | null): PlanDay {
  if (!week || day.kind !== 'strength') return day;
  const [, title, advice] = v10Phase(week);
  const guidance = week === 5 ? day.note.replace('Leave 1–2 clean reps in reserve. ', '').replace('Leave two clean reps on main lifts and avoid grinding.', 'Avoid grinding.') : day.note;
  const note = ('Week ' + week + ' · ' + title + '. ' + advice + ' ' + guidance).slice(0, 500);
  if (week !== 5 && week !== 8) return { ...day, note };
  const exercises = day.exercises.filter(item => !item.optionalWork || (week === 8 && item.measurement)).map(item => ({
    ...item, sets: Math.max(1, Math.round(item.sets * 0.6)),
    ...(week === 8 && item.measurement ? { target: '1 rep' } : {}),
    ...(item.targetRir ? { targetRir: week === 5 ? 3 : 2, targetRpe: week === 5 ? 7 : 8 } : {}),
  }));
  return adjustedDuration(day, { ...day, exercises, note });
}

/** Resolve from the saved week each time. Calendar changes never move a missed session. */
export function resolveV10Base(base: PlanDay[], settings: MasterProgramSettings, date: string, weekend?: PlanDay[]) {
  const match = getCalendarMatch(settings, sundayForDate(date));
  const plan = structuredClone(base);
  if (match.scheduled) {
    const saved = weekend?.[1];
    const game = saved?.programSessionId === 'v10-match' && saved.kind === 'sport'
      ? structuredClone(saved) : createV10VolleyballMasterPlan(true)[6];
    game.startTime = match.startTime;
    plan[6] = game;
  }
  return settings.eliteV12 || settings.adaptiveV11 ? plan : offerPerformanceWork(plan);
}

export function resolveV10Plan(base: PlanDay[], settings: MasterProgramSettings, date: string, week: number | null,
  weekend?: PlanDay[], original = false) {
  const sunday = Date.parse(sundayForDate(date));
  const dayKey = (index: number) => new Date(sunday + (index - 6) * 86400000).toISOString().slice(0, 10);
  return resolveV10Base(base, settings, date, weekend).map((day, index) => {
    const calendar = settings.eliteV12 ? settings.athleteCalendar : undefined;
    const key = dayKey(index);
    const change = dayChange(calendar, key);
    if (change?.kind === 'practice') {
      const {startTime,endTime} = change;
      const minutes = (clock:string) => Number(clock.slice(0,2))*60 + Number(clock.slice(3));
      return {...sport('friday-sport','Volleyball practice','Log actual minutes and effort. No extra gym work today.'),
        startTime, durationRange:startTime+'–'+endTime, minutes:Math.min(600,minutes(endTime)-minutes(startTime))};
    }
    if (change?.kind === 'match') {
      return { ...createV10VolleyballMasterPlan(true)[6], startTime: change.startTime };
    }
    if ((change?.kind === 'cancelled' && day.kind === 'sport' && index !== 6) ||
        (change?.kind === 'missed' && day.kind === 'strength')) {
      return { ...v10Recovery(), note: 'Rest or move comfortably. Continue with the next planned session. No catch-up sets.' };
    }
    const protect = nearMatch(calendar, key);
    const reported = getCoachReadinessStatus(settings, key);
    const readiness = protect && reported !== 'red' ? 'yellow' : reported;
    const postMatch = index === 0 && getCalendarMatch(settings, dayKey(-1)).scheduled && !readiness;
    const resolve = (workout: PlanDay) => {
      const current = original && !protect ? workout : v10Readiness(settings.eliteV12 ? eliteDose(workout, week) : phaseDose(workout, week), postMatch ? 'yellow' : readiness);
      if (postMatch && !original) current.note = 'Sunday match scheduled. Check recovery before heavy work.';
      return applyV9Clearance(current, settings.clearance);
    };
    return { ...resolve(day), ...(protect ? { extraSession: undefined } : day.extraSession ? { extraSession: resolve(day.extraSession) } : {}) };
  });
}
