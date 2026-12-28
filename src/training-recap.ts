import { formatWorkoutSet } from './workout-achievements.ts';
import { getTrainingExposureSummary } from './training-exposure.ts';
import type { ReportSession } from './weekly-report.ts';
import type { ActivityRecord } from './activities.ts';
import type { PerformanceData } from './performance-data.ts';

/** Use only work actually performed. A fresh check-in still determines the next prescription. */
export function effortRecap(session: ReportSession) {
  if (session.kind !== 'strength') return;
  const stopped = session.exercises.find(ex => ex.stoppedForPain || ex.painReview);
  if (stopped) return { title: stopped.name, result: 'Pain flagged', reason: 'Review symptoms before repeating this lift.', next: 'Keep painful movements out until reviewed.' };
  const sets = session.exercises.filter(ex => ex.mode !== 'timed' && !ex.preparationOnly && !ex.measurement && !ex.quantityUnit && !ex.jumpContactsPerRep)
    .flatMap(ex => {
      const target = ex.targetRir ?? (ex.targetRpe != null ? 10 - ex.targetRpe : undefined);
      return ex.logs.filter(log => log.done && !!log.reps).map(log => ({ log, ex, target }));
    });
  const missed = sets.filter(({ log, target }) => log.formBreak || (log.rir != null && target != null && log.rir < target)).at(-1);
  const reference = missed ?? sets.find(({ log, target }) => target != null && log.rir != null) ?? sets[0];
  if (!reference) return;
  const { ex, log, target } = reference;
  const performance = formatWorkoutSet(ex, log);
  const reserve = target == null ? '' : ' · target ' + target + ' RIR';
  const recorded = log.rir == null ? 'Effort unrecorded' : log.rir + ' reps left';
  if (missed) {
    const corrected = target != null && sets.slice(sets.indexOf(missed) + 1).find(item =>
      item.ex === ex && !item.log.formBreak && item.log.rir != null && item.log.rir >= target);
    const reason = log.formBreak ? 'Form broke down' : recorded;
    if (corrected) {
      const adjusted = formatWorkoutSet(ex, corrected.log);
      return { title: ex.name, result: 'Back on target', reason: performance + ' · ' + reason + reserve + '. Then ' + adjusted + ' with ' + corrected.log.rir + ' left.',
        next: 'If equally recovered, use ' + adjusted + ' as your starting reference and keep ' + target + ' reps in reserve.' };
    }
    return { title: ex.name, result: 'Ease the effort', reason: performance + ' · ' + reason + reserve + '.',
      next: 'Use an easier load or fewer reps. Stop while form is steady' + (target == null ? '.' : ' with ' + target + ' reps left.') };
  }
  return { title: ex.name, result: performance,
    reason: recorded + reserve + (ex.equipmentLabel ? ' · ' + ex.equipmentLabel : '') + '.',
    next: log.rir == null ? 'Record how many more clean reps you could do before increasing load.'
      : 'If equally recovered, repeat ' + performance + ' on the same equipment' +
        (target == null ? '.' : ' with ' + target + ' reps left. Stop early if form changes.') };
}

export function coachNote({ sessions, activities, performance, startDate, endDate, includeReadiness = false, includeLifts = true }:
  { sessions: readonly ReportSession[]; activities: readonly ActivityRecord[]; performance?: PerformanceData; startDate: string; endDate: string; includeReadiness?: boolean; includeLifts?: boolean }) {
  const within = (date: string) => date >= startDate && date <= endDate;
  const week = sessions.filter(item => item.status === 'completed' && item.deletedAt == null && within(item.date));
  const gym = week.filter(item => item.kind === 'strength');
  const exposure = getTrainingExposureSummary({ sessions: week, activities, startDate, endDate });
  const working = gym.flatMap(item => item.exercises.filter(ex => !ex.preparationOnly));
  const count = working.reduce((n, ex) => n + ex.logs.filter(log => log.done).length, 0);
  const incomplete = working.filter(ex => !ex.logs.some(log => log.done));
  const lines = [
    'Training · ' + startDate + ' to ' + endDate,
    gym.length + ' strength sessions · ' + count + ' completed sets · ' + exposure.completedGymContacts + ' logged gym jump contacts',
    exposure.volleyballSessions + ' volleyball sessions · ' + exposure.peSessions + ' PE sessions',
  ];
  if (exposure.recordedVolleyballContacts || exposure.recordedPeContacts || exposure.recordedOtherContacts)
    lines.push('Recorded hard jumps · ' + exposure.recordedVolleyballContacts + ' volleyball, ' + exposure.recordedPeContacts + ' PE, ' + exposure.recordedOtherContacts + ' other');
  if (exposure.estimatedSportContacts) lines.push('Estimated sport contacts · ' + exposure.estimatedSportContacts);
  if (exposure.unmeasuredSportSessions) lines.push('Missing contact counts · ' + exposure.unmeasuredSportSessions + ' sessions');
  if (exposure.unclassifiedSportContacts) lines.push('Sport contacts with unknown source · ' + exposure.unclassifiedSportContacts);
  for (const jump of performance?.jumps ?? []) {
    if (within(jump.date)) lines.push(jump.date + ' · ' + jump.type + ' ' + jump.measurement + ' ' + jump.cm + ' cm' + (jump.source === 'video-estimate' ? ' (estimated)' : ''));
  }
  if (includeLifts) {
    for (const session of gym) {
      for (const ex of session.exercises) {
        const done = ex.logs.filter(log => log.done);
        if (!ex.preparationOnly && done.length) lines.push(session.date + ' · ' + ex.name + ' · ' + done.map(log =>
          formatWorkoutSet(ex, log) + (log.rir == null ? '' : ' (' + log.rir + ' RIR)')).join(', '));
      }
    }
    if (incomplete.length) lines.push('No sets logged · ' + incomplete.map(ex => ex.name).join(', '));
  }
  if (includeReadiness) {
    const checks = performance?.readiness.filter(check => within(check.date)) ?? [];
    for (const check of checks) lines.push(check.date + ' · ' + check.energy + ' energy, ' + check.soreness + ' soreness');
    if (!checks.length) lines.push('No readiness check-ins recorded.');
  }
  return lines.join('\n');
}
