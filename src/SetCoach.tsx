import { needsMachineLabel } from './exercise-library';
import type { Coaching } from './adaptive-coach';
import { readinessOptions } from './pre-workout';
import type { FocusedExercise } from './FocusedWorkout';
import type { PreviousPerformance } from './history-cache';
import { formatPreviousSet } from './previous-performance';
import './set-coach.css';

export type PainAction = (key: string, action: 'stop' | 'undo' | 'review') => void;
const guidance = {
  baseline: 'Start light. Record a comfortable working load.',
  planned: 'Programme starting load. Adjust after warming up.',
  load: 'Two full sessions at the top. Increase only with clean form.',
  reps: 'Build reps before adding weight.',
  hold: 'Repeat clean reps. Record your reserve.',
  steady: 'Keep this session controlled.',
  hard: 'More reserve after a difficult set.',
  lighter: 'Lighter day. Leave extra reserve.',
  easy: 'Try one more controlled rep at this load.',
  last: 'Based on your last set today.',
  quality: 'Stay in control.',
  deload: 'Deload week. Keep three reps in reserve.',
  test: 'Test week. Save energy for measured jumps.',
  return: 'Four weeks or more since this set. Rebuild from a lighter step.',
  gap: 'Training gap. Repeat this load before increasing.',
  sport: 'Keep reserve for sport. No added load today.',
  repsOnly: 'Week 2. Repeat the top reps before adding load.',
  increment: 'The available weight step is too large. Repeat with control.',
  technique: 'Baseline week. Rehearse the lower end of the range.',
};

export function SetCoach({ exercise, index, prior, onPain, coaching, trend }: {
  coaching?: Coaching;
  trend?: string;
  exercise: FocusedExercise; index: number; prior: PreviousPerformance | null; onPain?: PainAction;
}) {
  const log = exercise.logs[index];
  const target = log.coach;
  if (exercise.stoppedForPain || exercise.painReview) return <div className="set-coach" role="alert">
    <strong>{exercise.stoppedForPain ? 'Movement stopped' : 'Previously stopped for pain'}</strong>
    <span>Skip this movement. Seek professional guidance for new, persistent or worsening symptoms. No remaining sets will be recorded automatically.</span>
    {onPain && <button type="button" className="text-button" onClick={() => onPain(exercise.key, exercise.stoppedForPain ? 'undo' : 'review')}>
      {exercise.stoppedForPain ? 'Undo mistaken stop' : 'Reviewed and pain-free · start fresh'}
    </button>}
  </div>;
  if (!target) return null;
  const { kg, reps, reason } = target;
  const factors: string[] = readinessOptions.filter(([key]) => coaching?.flags?.includes(key)).map(([,label]) => label);
  if (coaching?.matchSoon) factors.push('Match nearby');
  else if (coaching?.volleyballSoon) factors.push('Practice within 24 h');
  const manual = ['manual', 'planned'].includes(log.inputSources?.kg ?? '') && kg !== log.kg
    || log.inputSources?.reps === 'manual' && reps !== log.reps;
  const last = exercise.logs.slice(0, index).reverse().find(row => row.done);
  const previous = formatPreviousSet(exercise, prior?.log);
  const delta = kg != null && prior?.log.kg != null ? Math.round((kg - prior.log.kg) * 1000) / 1000 : 0;
  const repDelta = reps != null && prior?.log.reps != null && !exercise.quantityUnit ? reps - prior.log.reps : 0;
  const quality = reason === 'quality';
  const up = reason === 'load' || reason === 'reps' || reason === 'easy';
  const down = reason === 'hard' || reason === 'lighter' || reason === 'return';
  const action = quality ? 'Quality' : down ? '↓ Ease off' : up ? '↑ Progress'
    : reason === 'baseline' ? 'Baseline' : reason === 'planned' ? 'Planned'
    : reason === 'last' && delta ? 'Last set' : '→ Maintain';
  const load = exercise.mode === 'weight' ? kg == null ? 'Find load' : kg + (exercise.loadBasis ? ' kg / hand' : ' kg')
    : exercise.mode === 'bodyweight' && !exercise.quantityUnit ? kg ? '+' + kg + ' kg' : 'Bodyweight' : '';
  const work = exercise.mode === 'timed' || reps == null ? exercise.target : reps + (exercise.quantityUnit ? ' m' : ' reps');
  const duration = exercise.mode === 'timed';
  const difference = [
    delta && (delta > 0 ? '+' : '') + delta + ' kg',
    repDelta && (repDelta > 0 ? '+' : '') + repDelta + (Math.abs(repDelta) === 1 ? ' rep' : ' reps'),
  ].filter(Boolean).join(' · ') || (exercise.measurement ? 'Measure if available' : duration ? 'Hold with control' : 'Same target');
  const verify = needsMachineLabel(exercise);
  const reserve = exercise.targetRir != null ? 'RIR ' + exercise.targetRir : exercise.targetRpe ? !duration && exercise.mode === 'weight' ? 'RIR ' + (10 - exercise.targetRpe) : 'RPE ' + exercise.targetRpe
    : quality ? 'Stop before fatigue' : 'RIR 2';
  const note = reason === 'last' && last?.kg != null && kg !== last.kg
    ? 'Reps from today’s last set (' + last.kg + ' kg). Load capped at the lower comparable target.'
    : quality && exercise.cue ? exercise.cue : guidance[reason];
  const ordinal = (log.originalSetIndex ?? index) + 1;
  return <div className="set-coach" aria-label="Set recommendation" role="group">
    <div className="set-coach__bar">
      <span>Set {index + 1} of {exercise.logs.length}</span>
      <b data-tone={down ? 'reduce' : up ? 'progress' : 'neutral'}>{action}</b>
    </div>
    <div className="set-coach__dose">
      <strong className="set-coach__target">{load && load + (kg == null && exercise.mode === 'weight' ? ' · ' : ' × ')}{work}{exercise.perSide && ' / side'}</strong>
      <strong>{reserve}</strong>
    </div>
    {previous && prior ? <div className="set-coach__prior">
      <span>Previous · {prior.session.date} · set {ordinal}{verify ? ' · verify setup' : exercise.equipmentLabel && ' · ' + exercise.equipmentLabel}</span>
      <strong>{previous}{prior.log.rir != null && ' · RIR ' + prior.log.rir}</strong>
    </div> : <span className="set-coach__hint">{kg == null && exercise.mode === 'weight'
      ? 'Try a light weight. Stop with ' + (exercise.targetRir ?? 2) + ' good reps left. Enter 0 for no load.'
      : 'No comparable set yet'}</span>}
    {factors.length > 0 && <span className="set-coach__hint">{coaching?.dose === 'lighter' ? 'Lighter' : 'Today'} · {factors.join(' · ')}</span>}
    {previous && (delta !== 0 || repDelta !== 0) && <span className="set-coach__hint">{difference} · {note}</span>}
    <div className="dose-more">
      <details>
        <summary>{manual && !log.done ? 'Manual entry kept' : 'Why this target?'}</summary>
        {(!previous || (!delta && !repDelta)) && <span className="set-coach__why">{note}</span>}
        {trend && !quality && <span>{trend}</span>}
        {last && !quality && <span>Last today · {formatPreviousSet(exercise, last)}{last.rir != null && ' · RIR ' + last.rir}{last.formBreak && ' · form broke down'}</span>}
        {!quality && <span>Too hard? Reduce one step or stop earlier. Too easy? Record your actual reserve before adding weight.</span>}
        <span>{exercise.logs.length} {exercise.logs.length === 1 ? 'set' : 'sets'} × {exercise.target}{exercise.perSide && ' / side'} · {reserve}</span>
        <span>RIR means the number of good reps you could still do.</span>
        {previous && prior && <>
          <span>Compared with working set {ordinal} {verify ? '· setup unconfirmed' : 'on the same setup'} · {difference}</span>
          {prior.exercise.logs.map((row, i) => row.done && <span key={row.id}>Set {(row.originalSetIndex ?? i) + 1} · {formatPreviousSet(exercise, row)}{row.rir != null && ' · RIR ' + row.rir}</span>)}
        </>}
        {!quality && exercise.cue && <span className="set-coach__cue">{exercise.cue}</span>}
      </details>
      <span>{exercise.superset && index < (exercise.superset.rounds ?? exercise.logs.length)
        ? exercise.superset.order === 1 ? 'Next exercise' : 'Rest ' + exercise.superset.restAfterRound + ' s'
        : exercise.rest ? 'Rest ' + exercise.rest + ' s' : 'No rest timer'}</span>
      {onPain && <button className="text-button" type="button" onClick={() => onPain(exercise.key, 'stop')}>Stop for pain</button>}
    </div>
  </div>;
}
