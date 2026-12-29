import { adjustedWorkoutLoad, exerciseLoadIncrement } from './workout-input-steps.ts';
import { getProgressionRecommendation, repRange } from './performance-insights.ts';
import { formatWorkoutSet } from './workout-achievements.ts';
import { getTrainingExposureSummary } from './training-exposure.ts';
import type { ReportSession } from './weekly-report.ts';
import type { ActivityRecord } from './activities.ts';
import type { PerformanceData } from './performance-data.ts';

/** Use only work actually performed. A fresh check-in still determines the next prescription. */
export function effortRecap(session: ReportSession, history: readonly ReportSession[] = []) {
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
    const step = exerciseLoadIncrement(ex);
    const range = repRange(ex.target);
    const lower = ex.mode === 'weight' && log.kg && log.kg > step && range && !/assist/i.test(ex.name)
      ? adjustedWorkoutLoad(log.kg,-1,step) : null;
    if (lower && range && target != null) return { title: ex.name, result: 'Ease the effort', reason: performance + ' · ' + reason + reserve + '.',
      next: 'If recovered, try ' + lower + (ex.loadBasis ? ' kg per hand' : ' kg') + ' × ' + range[0] +
        ' on the same setup. Leave ' + target + ' reps. Skip extra sets if form slips.' };
    return { title: ex.name, result: 'Ease the effort', reason: performance + ' · ' + reason + reserve + '.',
      next: 'Use an easier load or fewer reps. Stop while form is steady' + (target == null ? '.' : ' with ' + target + ' reps left.') };
  }
  if (history.length && session.coaching?.dose === 'build' && !session.coaching.matchSoon && !session.coaching.volleyballSoon &&
      !session.coaching.flags?.length && log.rir != null && ![1,4,8].includes(session.coaching.eliteWeek ?? 0)) {
    const prior = history.filter(row => row.date < session.date && row.id !== session.id);
    const advice = getProgressionRecommendation(ex,[...prior,session],session.date);
    if (['reps','load'].includes(advice.kind) && advice.kg && advice.reps && ex.mode==='weight') {
      return { title:ex.name,result:performance,reason:recorded+reserve+'. '+advice.cue,
        next:'If the next session is a build day and you feel recovered, try ' + advice.kg +
          (ex.loadBasis ? ' kg per hand' : ' kg') + ' × ' + advice.reps + ' on the same equipment. Follow the new check-in first.' };
    }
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
