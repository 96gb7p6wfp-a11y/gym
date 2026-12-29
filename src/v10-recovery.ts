import type { PlanDay, PlanExercise } from './workout-customization';
import type { ReadinessEntry } from './performance-data';
import type { TrainingExposure } from './training-exposure';

type Observation = { date: string; programSessionId?: string; name?: string; deletedAt?: number | null; trainingExposure?: TrainingExposure; intensity?: string };

/** A prompt for the athlete's own decision, never an inferred clearance or readiness score. */
export function v10RecoveryAdvice(date: string, plan: PlanDay, reports: readonly ReadinessEntry[],
  sessions: readonly (Observation & { status: string })[], activities: readonly { activity: Observation }[], adaptive = false, practiceSoon = false) {
  if ((!adaptive && plan.programRevision !== '10') || plan.kind !== 'strength') return;
  const sunday = plan.programSessionId === 'v10-lower-b';
  const after = new Date(Date.parse(date) - (sunday ? 2 : 1) * 86400000).toISOString().slice(0, 10);
  const recent = [...sessions.filter(row => row.status === 'completed'), ...activities.map(row => row.activity)]
    .filter(row => row.deletedAt == null && row.date >= after && row.date <= date);
  const report = reports.find(row => row.date === date);
  const pain = Object.values(report?.joints ?? {}).includes('pain');
  const sore = report?.soreness === 'high' || report?.energy === 'low' || Object.values(report?.joints ?? {}).includes('sore')
    || recent.some(({ trainingExposure: row }) => [row?.shoulderSoreness, row?.kneeSoreness, row?.achillesSoreness].includes('high'));
  const nearPractice = practiceSoon && plan.programSessionId === 'v10-lower-a';
  const hard = recent.some(row => row.programSessionId === 'v10-match' || /\bmatch\b/i.test(row.name ?? '') || row.intensity === 'hard' || (row.trainingExposure?.sessionRpe ?? 0) >= 8);
  const legSymptoms = recent.some(({ trainingExposure: row }) =>
    [row?.achillesSoreness, row?.kneeSoreness].some(value => value && value !== 'none'));
  const detail = pain ? 'You reported pain or instability today. Stop the provoking movement and get professional advice if symptoms persist or worsen.'
    : sore ? 'Recent logs flag soreness or low energy. Choose recovery if symptoms continue.'
    : nearPractice ? 'Volleyball is within 24 hours. Save the jumps for court and keep lower-body work light.'
    : hard ? 'Recent training was logged as hard. Recheck fatigue before adding load or jumps.'
    : sunday ? 'Check recovery after Friday PE and volleyball. Choose rest or mobility if fatigue remains.'
    : 'Check soreness and movement quality. Stop painful work and seek guidance if symptoms worsen.';
  const contacts = recent.reduce((sum, {trainingExposure: entry}) =>
    entry?.contactSource === 'recorded' && (entry.sport === 'volleyball' || entry.sport === 'pe')
      ? sum + (entry.hardJumpContacts ?? 0) : sum, 0);
  const workload = contacts ? ` Court and PE since ${after} · ${contacts} recorded hard jump${contacts === 1 ? '' : 's'}.` : '';
  return { detail: detail + workload, sunday, pain, caution: pain || sore || hard || nearPractice, skipExtras: pain || sore || hard || legSymptoms || nearPractice };
}

const movements = new Map([
  ['master-v10-pogo', 'pogo'], ['master-v10-touch', 'approach-jump'],
  ['master-v10-court-acceleration', 'acceleration-sprint-5m'],
  ['master-v10-calf-hold', 'standing-calf-isometric'], ['master-v10-split-hold', 'split-squat-isometric'],
]);

export type V10Selection = Record<string, number>;
export type V10Option = Pick<PlanExercise, 'key' | 'name' | 'target' | 'perSide'> & { doses: number[]; selected: number };

/** Recheck the resolved prescription on Start. Only the session copy receives these choices. */
export function selectV10Work(day: PlanDay, selection: V10Selection, ready: boolean, week?: number | null, deloadWeek = 5) {
  const options: V10Option[] = [];
  if (day.programRevision !== '10' || day.kind !== 'strength') return { plan: day, options };
  let addedMinutes = 0;
  let changed = false;
  const exercises = day.exercises.map(item => {
    if (!item.exerciseId || movements.get(item.key) !== item.exerciseId) return item;
    const enabled = ready && !item.preparationOnly && week !== deloadWeek && (week !== 8 || item.measurement === 'touch');
    const doses = item.exerciseId === 'pogo' && item.sets === 2 ? [1, 2] : [item.sets];
    const initial = item.optionalWork ? 0 : item.sets;
    const request = selection[item.key] ?? initial;
    const selected = enabled && doses.includes(request) ? request : 0;
    if (enabled) options.push({ key: item.key, name: item.name, target: item.target, perSide: item.perSide, doses, selected });
    if (initial === selected) return item;
    changed = true;
    addedMinutes += (selected - initial) * (item.rest + 30) / 60;
    return { ...item, optionalWork: selected === 0, sets: selected || item.sets };
  });
  if (!changed) return { plan: day, options };
  const minutes = Math.max(5, day.minutes + Math.round(addedMinutes));
  return { plan: { ...day, exercises, minutes, durationRange: 'About ' + minutes + ' min' }, options };
}
