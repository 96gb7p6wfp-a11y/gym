import { useState } from 'react';
import { parseWorkoutWeight } from './workout-weight';
import type { FocusedExercise, FocusedSetLog } from './FocusedWorkout';

export type RampSet = { id: string; kg: number; reps: number };
export interface SetActionsProps {
  onAddSet?: (key: string) => void;
  onRampChange?: (key: string, values: RampSet[]) => void;
  onSkipSet?: (exercise: FocusedExercise, log: FocusedSetLog) => void;
}

export function SetActions({ exercise, log, onAddSet, onRampChange, onSkipSet }: SetActionsProps & {
  exercise: FocusedExercise; log?: FocusedSetLog;
}) {
  const [load, setLoad] = useState('');
  const [count, setCount] = useState('');
  const [error, setError] = useState('');
  const ramps = exercise.rampSets ?? [];
  const skipped = exercise.logs.filter(row => row.skipped);
  function record() {
    const kg = parseWorkoutWeight(load).value;
    const reps = Number(count);
    if (kg == null || !Number.isInteger(reps) || reps < 1 || reps > 1000) {
      setError('Enter 0–2,000 kg and a whole number of reps from 1 to 1,000.');
      return;
    }
    onRampChange?.(exercise.key, [...ramps, { id: crypto.randomUUID(), kg, reps }]);
    setLoad(''); setCount(''); setError('');
  }
  return <div className="set-actions">
    {onRampChange && exercise.mode === 'weight' && !exercise.preparationOnly &&
      <details className="ramp-sets">
        <summary>Warm-up{ramps.length ? ' · ' + ramps.length : ''}</summary>
        <div>
          <p>Practice sets stay out of working totals and recommendations.</p>
          {ramps.map((row, i) => <div key={row.id}><strong>{row.kg} kg × {row.reps}</strong>
            <button type="button" aria-label={'Remove warm-up ' + (i + 1)} onClick={() => onRampChange(exercise.key, ramps.filter(item => item !== row))}>Remove</button></div>)}
          <div>
            <input inputMode="decimal" aria-label="Warm-up kg" placeholder="kg" value={load} onChange={event => setLoad(event.target.value)} />
            <input inputMode="numeric" aria-label="Warm-up reps" placeholder="reps" value={count} onChange={event => setCount(event.target.value)} />
            <button type="button" onClick={record} disabled={ramps.length >= 30}>Log warm-up</button>
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
      </details>}
    {log && !log.done && !log.skipped && onSkipSet && <button type="button" onClick={() => onSkipSet(exercise, log)}>Skip set {exercise.logs.indexOf(log) + 1}</button>}

    {onAddSet && <button type="button" onClick={() => onAddSet(exercise.key)} disabled={exercise.logs.length >= 30}>+ Add set</button>}
    {onSkipSet && skipped.length > 0 && <div className="skipped-rows">{skipped.map(row =>
      <button key={row.id} type="button" onClick={() => onSkipSet(exercise, row)}>Restore set {exercise.logs.indexOf(row) + 1}</button>
    )}</div>}
  </div>;
}
