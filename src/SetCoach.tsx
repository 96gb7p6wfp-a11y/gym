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

export function SetCoach({ exercise, index, prior, onPain }: {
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
  const manual = ['manual', 'planned'].includes(log.inputSources?.kg ?? '') && kg !== log.kg
    || log.inputSources?.reps === 'manual' && reps !== log.reps;
  const previous = formatPreviousSet(exercise, prior?.log);
  const delta = kg != null && prior?.log.kg != null ? Math.round((kg - prior.log.kg) * 1000) / 1000 : 0;
  const repDelta = reps != null && prior?.log.reps != null && !exercise.quantityUnit ? reps - prior.log.reps : 0;
  const quality = reason === 'quality';
  const up = reason === 'load' || reason === 'reps' || reason === 'easy';
  const down = reason === 'hard' || reason === 'lighter' || reason === 'return';
  const action = quality ? 'Quality' : down ? '↓ Ease off' : up ? '↑ Progress'
    : reason === 'baseline' ? 'Baseline' : reason === 'planned' ? 'Planned'
    : reason === 'last' && delta ? 'Last set' : '→ Maintain';
  const load = exercise.mode === 'weight' ? kg == null ? 'Find load' : kg + ' kg'
    : exercise.mode === 'bodyweight' && !exercise.quantityUnit ? kg ? '+' + kg + ' kg' : 'Bodyweight' : '';
  const work = exercise.mode === 'timed' || reps == null ? exercise.target : reps + (exercise.quantityUnit ? ' m' : ' reps');
  const duration = exercise.mode === 'timed';
  const difference = delta ? (delta > 0 ? '+' : '') + delta + ' kg'
    : repDelta ? (repDelta > 0 ? '+' : '') + repDelta + ' reps'
    : exercise.measurement ? 'Measure if available' : duration ? 'Hold with control' : 'Same target';
  const reserve = exercise.targetRir != null ? 'RIR ' + exercise.targetRir : exercise.targetRpe ? !duration && exercise.mode === 'weight' ? 'RIR ' + (10 - exercise.targetRpe) : 'RPE ' + exercise.targetRpe
    : quality ? 'Stop before fatigue' : 'RIR 2';
  return <div className="set-coach" aria-label="Set recommendation" role="group">
    <div className="set-coach__bar"><span>Set {index + 1} of {exercise.logs.length}</span>
      <b data-tone={down ? 'reduce' : up ? 'progress' : 'neutral'}>{action}</b></div>
    <div className="set-coach__dose">
      <span>{log.done ? 'Recommended' : 'Today’s recommendation'}</span>
      <strong className="set-coach__target">{load && load + ' × '}{work}{exercise.perSide && ' / side'}</strong>
      <strong>{exercise.logs.length} sets × {exercise.target}{exercise.perSide && ' / side'}</strong>
    </div>
    <div className="set-coach__bar"><strong>{reserve}</strong><strong>{exercise.superset && index < (exercise.superset.rounds ?? exercise.logs.length)
        ? exercise.superset.order === 1 ? 'Next exercise' : 'Rest ' + exercise.superset.restAfterRound + ' s'
        : exercise.rest ? 'Rest ' + exercise.rest + ' s' : 'No timed rest'}</strong></div>
    {previous && prior ? <div className="set-coach__prior"><span>Previous · {prior.session.date}</span>
      <strong>{previous} · {difference}</strong></div>
      : <span className="set-coach__hint">No comparable set yet</span>}
    {manual && !log.done && <b>Manual entry kept</b>}
    <span className="set-coach__why">{quality && exercise.cue ? exercise.cue : guidance[reason]}</span>
    {!quality && exercise.cue && <span className="set-coach__cue">{exercise.cue}</span>}
    {onPain && <button className="text-button" type="button" onClick={() => onPain(exercise.key, 'stop')}>Stop for pain</button>}
  </div>;
}
