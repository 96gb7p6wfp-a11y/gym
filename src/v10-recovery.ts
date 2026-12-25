import type { PlanDay } from './workout-customization';
import type { ReadinessEntry } from './performance-data';
import type { TrainingExposure } from './training-exposure';

type Observation = { date: string; deletedAt?: number | null; trainingExposure?: TrainingExposure; intensity?: string };

/** A prompt for the athlete's own decision, never an inferred clearance or readiness score. */
export function v10RecoveryAdvice(date: string, plan: PlanDay, reports: readonly ReadinessEntry[],
  sessions: readonly (Observation & { status: string })[], activities: readonly { activity: Observation }[]) {
  if (plan.programRevision !== '10' || plan.kind !== 'strength') return;
  const sunday = plan.programSessionId === 'v10-lower-b';
  const after = new Date(Date.parse(date) - (sunday ? 2 : 1) * 86400000).toISOString().slice(0, 10);
  const recent = [...sessions.filter(row => row.status === 'completed'), ...activities.map(row => row.activity)]
    .filter(row => row.deletedAt == null && row.date >= after && row.date <= date);
  const report = reports.find(row => row.date === date);
  const pain = Object.values(report?.joints ?? {}).includes('pain');
  const sore = report?.soreness === 'high' || report?.energy === 'low' || Object.values(report?.joints ?? {}).includes('sore')
    || recent.some(({ trainingExposure: row }) => [row?.shoulderSoreness, row?.kneeSoreness, row?.achillesSoreness].includes('high'));
  const hard = recent.some(row => row.intensity === 'hard' || (row.trainingExposure?.sessionRpe ?? 0) >= 8);
  const detail = pain ? 'You reported pain or instability today. Stop the provoking movement and get professional advice if symptoms persist or worsen.'
    : sore ? 'Recent logs flag soreness or low energy. Choose recovery if symptoms continue.'
    : hard ? 'Recent training was logged as hard. Recheck fatigue before adding load or jumps.'
    : sunday ? 'Check recovery after Friday PE and volleyball. Choose rest or mobility if fatigue remains.'
    : 'Check soreness and movement quality. Stop painful work and seek guidance if symptoms worsen.';
  return { detail, sunday, caution: pain || sore || hard };
}
