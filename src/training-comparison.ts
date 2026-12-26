import { coachPeriodStart, primaryCoachJump, type CoachJumpSeries, type CoachProgressPeriod } from './coach-progress.ts';
import { estimateOneRepMax, exercisePerformanceIdentity, isOneRepMaxExercise, type PerformanceSummary } from './performance-insights.ts';
import { isGymTraining } from './training-classification.ts';
import { shiftReportDate, type ReportSession } from './weekly-report.ts';
import type { ActivityRecord } from './activities.ts';
import type { PerformanceData } from './performance-data.ts';
import type { TrainingExposure } from './training-exposure.ts';

interface ComparisonInput {
  sessions: readonly ReportSession[];
  activities: readonly ActivityRecord[];
  performance?: Pick<PerformanceData, 'readiness'>;
  summary: Pick<PerformanceSummary, 'weight' | 'records'>;
  heights: readonly CoachJumpSeries[];
  touch?: CoachJumpSeries;
  liftId?: string;
  today: string;
  period: Exclude<CoachProgressPeriod, 'all'>;
}

// Null indicates no eligible observations. A measured zero is retained.
const add = (total: number | null, value: number) => (total ?? 0) + value;
const best = (values: number[]) => values.length ? Math.max(...values) : null;

/** Adjacent, equal, inclusive windows ending today. Never project the current
 * weekly programme, body weight or planned practice duration onto past dates. */
export function compareTraining({ sessions, activities, performance, summary, heights, touch, liftId, today, period }: ComparisonInput) {
  const start = coachPeriodStart(today, period);
  const mid = shiftReportDate(start, parseInt(period, 10) * 7 / 2);
  const saved = new Map(sessions.map(session => [session.id, session]));
  const extras = new Map<string, ActivityRecord>();
  for (const row of activities) {
    if (!saved.has(row.activity.id) && row.version >= (extras.get(row.activity.id)?.version ?? -1)) extras.set(row.activity.id, row);
  }
  function windowTotals(from: string, through: string) {
    const within = (date: string) => date >= from && date <= through;
    const jump = (series?: CoachJumpSeries) => best(series?.points.filter(item => within(item.date)).map(item => item.cm) ?? []);
    const weights = summary.weight.points.filter(item => within(item.date));
    const weight = weights.length >= 3 && weights.at(-1)!.date >= shiftReportDate(weights[0].date, 3)
      ? weights.reduce((sum, item) => sum + item.kg, 0) / weights.length : null;
    const fatigue = new Set<string>(), pain = new Set<string>(), checkIns = new Set<string>();
    for (const entry of performance?.readiness ?? []) {
      if (!within(entry.date)) continue;
      checkIns.add(entry.date);
      const joints = Object.values(entry.joints ?? {});
      if (joints.includes('pain')) pain.add(entry.date);
      if (joints.includes('sore') || entry.energy === 'low' || entry.soreness === 'high') fatigue.add(entry.date);
    }
    let gymSets = 0, gymContacts: number | null = null, volume: number | null = null, estimatedMax: number | null = null;
    let minutes: number | null = null, load: number | null = null, missingDuration = false, missingRpe = false;
    let recorded: number | null = null, estimated: number | null = null;
    function sport(name: string, duration: number, entry?: TrainingExposure) {
      if (entry?.sport ? entry.sport !== 'volleyball' : !/volleyball/i.test(name)) return;
      if (duration > 0) minutes = add(minutes, duration);
      else missingDuration = true;
      if (entry?.sessionRpe == null) missingRpe = true;
      else load = add(load, duration * entry.sessionRpe);
      if (entry?.hardJumpContacts == null) return;
      if (entry.contactSource === 'recorded') recorded = add(recorded, entry.hardJumpContacts);
      if (entry.contactSource === 'estimate') estimated = add(estimated, entry.hardJumpContacts);
    }
    for (const { activity } of extras.values()) {
      if (activity.deletedAt == null && within(activity.date)) sport(activity.name, activity.durationMinutes, activity.trainingExposure);
    }
    for (const session of saved.values()) {
      if (session.status !== 'completed' || session.deletedAt != null || !within(session.date)) continue;
      if (session.kind === 'sport') sport(session.name, session.elapsedMs / 60000, session.trainingExposure);
      const flags = session.coaching?.flags;
      if (flags) checkIns.add(session.date);
      if (flags?.some(key => ['energy', 'sleep', 'sore', 'stress'].includes(key))) fatigue.add(session.date);
      if (flags?.includes('pain') || session.exercises.some(item => item.stoppedForPain)) pain.add(session.date);
      if (!isGymTraining(session)) continue;
      for (const exercise of session.exercises) {
        if (exercise.preparationOnly) continue;
        const weighted = isOneRepMaxExercise(exercise);
        const selected = weighted && exercisePerformanceIdentity(exercise) === liftId;
        for (const log of exercise.logs) {
          if (!log.done) continue;
          gymSets++;
          if (log.reps == null || log.reps <= 0) continue;
          if (exercise.jumpContactsPerRep) gymContacts = add(gymContacts, exercise.jumpContactsPerRep * log.reps);
          if (!weighted || log.kg == null) continue;
          volume = add(volume, log.reps * log.kg);
          if (!selected || exercise.stoppedForPain || log.formBreak) continue;
          const estimate = estimateOneRepMax(log.kg, log.reps);
          if (estimate != null) estimatedMax = Math.max(estimatedMax ?? 0, estimate);
        }
      }
    }
    const records = summary.records.filter(item => within(item.date) && item.isNew && (item.kind === 'weight' || item.kind === 'reps')).length;
    return {
      from, through, standing: jump(primaryCoachJump(heights, 'standing')), approach: jump(primaryCoachJump(heights, 'approach')),
      touch: jump(touch), weight, estimatedMax, gymSets: gymSets || null, volume, gymContacts,
      minutes: missingDuration ? null : minutes, load: missingDuration || missingRpe ? null : load, recorded, estimated,
      fatigue: checkIns.size ? fatigue.size : null, checkIns: checkIns.size || null, pain: pain.size || null,
      records: gymSets || records ? records : null,
    };
  }
  return [windowTotals(start, shiftReportDate(mid, -1)), windowTotals(mid, today)] as const;
}
