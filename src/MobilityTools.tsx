import { useEffect, useId, useState } from 'react';
import { Timer } from 'lucide-react';
import { ExerciseGuide } from './ExerciseGuideTrigger';
import { findLibraryExercise } from './exercise-library';
import { MobilityDiagram } from './MobilityDiagram';
import { TimedSetControls } from './TimedSetControls';
import { applyTimedSetAction, type TimedSetExercise } from './timed-sets';
import { mobilityInfo, mobilityLibrary, type MobilityPreferences } from './v10-mobility';
import type { StretchStep } from './stretch-routine';
import './mobility.css';

export const movementSafety = 'Stay within a comfortable range. If pain appears or symptoms worsen, stop or modify the movement and seek professional guidance.';

// A preparation timer never writes into an exercise log or the rest clock.
function MovementTimer({ item, initial, onComplete }: { onComplete?: () => void; item: StretchStep; initial: number }) {
  const id = useId();
  const [now, setNow] = useState(Date.now);
  const [timer, setTimer] = useState<TimedSetExercise>({
    elapsedMs: 0, runningSince: null, logs: [{ id, done: false, seconds: initial }],
  });
  useEffect(() => {
    if (timer.runningSince == null) return;
    const interval = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(interval);
  }, [timer.runningSince]);
  return <TimedSetControls onPreparationDone={onComplete} setId={id} exerciseKey={item.key} exerciseName={item.name} target={initial + ' sec'}
    seconds={timer.logs[0].seconds} now={now} elapsedMs={timer.elapsedMs} runningSince={timer.runningSince}
    editing={false} label={item.name + ' timer seconds'} prefill={false}
    onSecondsChange={seconds => setTimer(previous => ({ ...previous, logs: [{ id, done: false, seconds }] }))}
    onTimer={(_, action) => {
      if (!action) return;
      const at = Date.now();
      setNow(at);
      setTimer(previous => applyTimedSetAction(previous, action, at));
    }} />;
}

export function MobilityTools({ item, preferences, onSkip, disabled, onComplete }: {
  onComplete?: () => void;
  item: StretchStep; preferences?: MobilityPreferences; onSkip?: (skip: boolean) => void; disabled?: boolean;
}) {
  const [timing, setTiming] = useState(false);
  const info = mobilityInfo(item);
  if (!info) return null;
  const note = preferences?.instructions.find(row => row.key === item.key)?.text;
  return <div className="mobility-tools">
    {note && <p className="mobility-note"><strong>Physio instructions</strong> {note}</p>}
    <div className="mobility-actions">
      <details>
        <summary aria-label={'Instructions for ' + item.name}>Guide</summary>
        <MobilityDiagram id={info.id} name={item.name} />
        <p>{info.purpose}</p>
        <p><strong>Alternative</strong> {info.alternative}</p>
        {findLibraryExercise({ name: item.name }) && <ExerciseGuide exercise={item} compact />}
      </details>
      {!item.done && !item.skipped && onSkip && <button type="button" aria-expanded={timing} aria-label={'Timer for ' + item.name}
        onClick={() => setTiming(!timing)}><Timer size={15} aria-hidden /> Timer</button>}
      {!item.done && onSkip && <button type="button" disabled={disabled}
        aria-label={(item.skipped ? 'Undo skip ' : 'Skip ') + item.name}
        onClick={() => { setTiming(false); onSkip(!item.skipped); }}>{item.skipped ? 'Undo skip' : 'Skip'}</button>}
    </div>
    {timing && onSkip && !item.done && !item.skipped && <>
      {/side|direction/i.test(item.target) && <p>Repeat the timer for each side or direction.</p>}
      <MovementTimer onComplete={onComplete && (() => { setTiming(false); onComplete(); })} item={item} initial={info.seconds} />
    </>}
  </div>;
}

export function MobilitySettings({ preferences, onSave, disabled }: {
  preferences?: MobilityPreferences; onSave: (value: MobilityPreferences) => Promise<boolean>; disabled: boolean;
}) {
  const [draft, setDraft] = useState<MobilityPreferences>(preferences ?? { disabled: [], instructions: [] });
  const [editing, setEditing] = useState(false);
  if (!editing) return <button type="button" className="btn secondary full" onClick={() => setEditing(true)}>Customize movements</button>;
  return <section className="mobility-settings">
    <h3>Customize movements</h3>
    <p>Applies to home recovery and future V10 sessions. Your private notes stay on this device and in your backups.</p>
    {mobilityLibrary.map(({ key, name }) => <details key={key}>
      <summary>{name}{draft.disabled.includes(key) ? ' · Off' : draft.instructions.some(row => row.key === key) ? ' · Note' : ''}</summary>
      <label><input type="checkbox" checked={!draft.disabled.includes(key)}
        onChange={event => setDraft({ ...draft, disabled: event.target.checked
          ? draft.disabled.filter(id => id !== key) : [...draft.disabled, key] })} /> Include {name}</label>
      <label>Physio instructions for {name}
        <textarea maxLength={500} value={draft.instructions.find(row => row.key === key)?.text ?? ''}
          onChange={event => {
            const text = event.target.value;
            const remaining = draft.instructions.filter(row => row.key !== key);
            setDraft({ ...draft, instructions: text ? [...remaining, { key, text }] : remaining });
          }} />
      </label>
    </details>)}
    <button className="btn full" type="button" disabled={disabled} onClick={async () => {
      if (await onSave(draft)) setEditing(false);
    }}>Save movements</button>
    <button type="button" className="text-button" disabled={disabled} onClick={() => {
      setDraft(preferences ?? { disabled: [], instructions: [] });
      setEditing(false);
    }}>Cancel</button>
  </section>;
}
