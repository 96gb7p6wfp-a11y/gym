import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui';
import { DecimalWeightInput } from './DecimalWeightInput';
import { PlanDaySchema } from './domain.js';
import { splitWorkingSets, addPlanExercise, movePlanExercise, removePlanExercise, replacePlanExercise, type CustomWorkout, type PlanDay, type PlanExercise, type TrainingGoal } from './workout-customization';
import { ExerciseLibrarySheet } from './ExerciseLibrarySheet';
import { toPlanExercise, type ExerciseReference } from './exercise-library';
import { estimateWorkoutMinutes } from './exercise-swap';
import './workout-builder.css';

export const WORKOUT_GOALS: { value: TrainingGoal; label: string }[] = [
  { value: 'strength', label: 'Strength' }, { value: 'hypertrophy', label: 'Muscle development' },
  { value: 'power', label: 'Power' }, { value: 'jump', label: 'Jump performance' },
  { value: 'mobility', label: 'Mobility' }, { value: 'recovery', label: 'Recovery' },
  { value: 'capacity', label: 'Athletic capacity' }, { value: 'sport', label: 'Volleyball' },
];

type WorkoutBuilderProps = {
  availableEquipment?: readonly string[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialWorkout?: PlanDay | CustomWorkout | null;
  onSave: (workout: PlanDay) => Promise<boolean | void> | boolean | void;
  title?: string;
  submitLabel?: string;
  recentExercises?: readonly ExerciseReference[];
  onStart?: (workout: PlanDay) => Promise<boolean | void> | boolean | void;
  startLabel?: string;
  startIsPrimary?: boolean;
};

function blankWorkout(): PlanDay {
  return { name: '', goal: 'strength', kind: 'strength', minutes: 45, note: '', exercises: [] };
}

/** A draft-only editor. Nothing reaches the saved plan until Save succeeds. */
export function WorkoutBuilder({ availableEquipment, open, onOpenChange, initialWorkout, onSave, title = 'Create workout', submitLabel = 'Save workout', recentExercises, onStart, startLabel = 'Start workout now', startIsPrimary = false }: WorkoutBuilderProps) {
  const [draft, setDraft] = useState<PlanDay>(blankWorkout);
  const [manualBudget, setManualBudget] = useState(false);
  const minutes = manualBudget ? draft.minutes : estimateWorkoutMinutes(draft.exercises);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [replaceIndex, setReplaceIndex] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingAction, setPendingAction] = useState<'save' | 'start'>('save');
  const [error, setError] = useState('');
  const wasOpen = useRef(false);
  const invalidWeights = useRef(new Set<string>());
  const savePending = useRef(false);
  const formId = useId();

  useEffect(() => {
    if (open && !wasOpen.current) {
      setManualBudget(!!initialWorkout);
      setDraft(initialWorkout ? structuredClone(initialWorkout) : blankWorkout());
      setEditingIndex(null); setLibraryOpen(false); setReplaceIndex(null); setError('');
      invalidWeights.current.clear();
    }
    wasOpen.current = open;
  }, [open, initialWorkout]);

  function patchExercise(index: number, patch: Partial<PlanExercise>) {
    setDraft(current => ({ ...current, exercises: current.exercises.map((exercise, i) => i === index ? { ...exercise, ...patch } : exercise) }));
    setError('');
  }

  function moveExercise(index: number, offset: -1 | 1) {
    const target = index + offset;
    if (target < 0 || target >= draft.exercises.length) return;
    setDraft(current => movePlanExercise(current, current.exercises[index].key, target));
    setEditingIndex(target);
  }

  function setPair(index: number, rest: number | null) {
    const row = draft.exercises[index];
    const id = row.superset?.id ?? crypto.randomUUID();
    const label = row.superset?.label ?? `Superset ${index + 1}`;
    setDraft(current => ({ ...current, exercises: current.exercises.map((item, position) => {
      if (row.superset ? item.superset?.id !== id : position !== index && position !== index + 1) return item;
      const order = item.superset?.order ?? (position === index ? 1 : 2);
      return { ...item, superset: rest == null ? undefined : { ...item.superset, id, label, order, restAfterRound: rest } };
    }) }));
  }

  function selectExercise(exercise: PlanExercise) {
    setDraft(current => {
      if (replaceIndex !== null) {
        invalidWeights.current.delete(current.exercises[replaceIndex].key);
        return replacePlanExercise(current, current.exercises[replaceIndex].key, exercise);
      }
      return addPlanExercise(current, exercise);
    });
    setEditingIndex(replaceIndex ?? draft.exercises.length);
    setLibraryOpen(false); setReplaceIndex(null); setError('');
  }

  async function save(action: 'save' | 'start' = 'save') {
    if (busy || savePending.current) return;
    if (action === 'start' && !onStart) return;
    setError('');
    if (invalidWeights.current.size) { setEditingIndex(draft.exercises.findIndex(exercise => invalidWeights.current.has(exercise.key))); setError('Check the starting weight. Use 0–2,000 kg.'); return; }
    const checked = PlanDaySchema.safeParse({ ...draft, minutes, name: draft.name.trim() });
    if (!checked.success) {
      const issue = checked.error.issues[0];
      const field = issue.path.at(-1);
      setError(field === 'name' ? 'Give your workout a name.' : field === 'sets' ? 'Use 1–20 sets per exercise.' : field === 'rest' ? 'Use a rest time from 0–600 seconds.' : field === 'targetRpe' ? 'Use a target RPE from 1–10, or leave it empty.' : field === 'targetRir' ? 'Use target RIR from 0–10, or leave it empty.' : 'Check the workout details before saving.');
      return;
    }
    if (!draft.exercises.length && draft.kind !== 'recovery') { setError('Add an exercise to your workout.'); return; }
    savePending.current = true; setPendingAction(action); setBusy(true);
    try {
      // Preserve valid day metadata such as a separately scheduled primer.
      const commit = action === 'start' ? onStart! : onSave;
      const result = await commit({ ...draft, ...checked.data });
      if (result === false) throw new Error(action === 'start' ? 'Could not start this workout. Your draft stays here; please try again.' : 'Could not save this workout. Try again.');
      onOpenChange(false);
    } catch (cause) { setError(cause instanceof Error ? cause.message : action === 'start' ? 'Could not start this workout. Your draft stays here; please try again.' : 'Could not save this workout. Try again.'); }
    finally { savePending.current = false; setBusy(false); }
  }

  return <>
    <Dialog open={open} onOpenChange={(next: boolean) => { if (!busy && !savePending.current) onOpenChange(next); }}>
      <DialogContent className="app-dialog workout-builder-sheet">
        <DialogHeader className="">
          <DialogTitle className="">{title}</DialogTitle>
          <DialogDescription className="">{onStart ? 'Start just this session, or save a reusable template. Your weekly plan stays unchanged.' : 'Save your exercise targets. Recorded workout history stays unchanged.'}</DialogDescription>
        </DialogHeader>
        <form id={formId} onSubmit={event => { event.preventDefault(); void save(startIsPrimary && onStart ? 'start' : 'save'); }} className="workout-builder">
          <fieldset disabled={busy} className="builder-fields">
            <div className="builder-basics">
              <label className="field-label">Workout name<input autoComplete="off" maxLength={80} value={draft.name} placeholder="Extra upper, jump session…" onChange={event => { setDraft(current => ({ ...current, name: event.target.value })); setError(''); }} /></label>
              <label className="field-label">Training goal<select value={draft.goal ?? ''} onChange={event => setDraft(current => ({ ...current, goal: event.target.value as TrainingGoal }))}>{!draft.goal && <option value="">Recommended session purpose</option>}{WORKOUT_GOALS.map(goal => <option key={goal.value} value={goal.value}>{goal.label}</option>)}</select></label>
            </div>

            <div className="builder-section-heading"><h3>Exercises</h3><span>{draft.exercises.length} {draft.exercises.length === 1 ? 'movement' : 'movements'}{draft.exercises.length > 0 && Number.isFinite(minutes) && ` · ${manualBudget ? 'Budget ' : '~'}${minutes} min`}</span></div>
            {draft.exercises.length === 0 && <p className="builder-empty">Choose the movements that fit your session.</p>}
            <ol className="builder-exercises">
              {draft.exercises.map((exercise, index) => {
                const partner = draft.exercises[index + 1];
                const pair = exercise.superset;
                const expanded = editingIndex === index;
                return <li key={exercise.key} className={expanded ? 'is-editing' : ''}>
                  <button className="builder-exercise-row" type="button" aria-label={`Edit ${exercise.name}` + (exercise.seriesRole ? exercise.seriesRole === 'top' ? ' top set' : ' back-off' : '')} aria-expanded={expanded} onClick={() => setEditingIndex(expanded ? null : index)}>
                    <span className="builder-exercise-order">{index + 1}</span>
                    <span className="builder-exercise-copy"><strong>{exercise.name}{exercise.seriesRole && (exercise.seriesRole === 'top' ? ' · Top set' : ' · Back-off')}</strong><span>{exercise.sets} × {exercise.target}{exercise.perSide ? ' / side' : ''}{pair && ` · ${pair.label} (${pair.order})`}</span></span>
                    {expanded ? <ChevronUp size={18} aria-hidden /> : <ChevronDown size={18} aria-hidden />}
                  </button>
                  {expanded && <div className="builder-exercise-edit">
                    <div className="builder-prescription-grid">
                      <label className="field-label">Sets<input type="number" inputMode="numeric" min={1} max={20} value={Number.isFinite(exercise.sets) ? exercise.sets : ''} onChange={event => patchExercise(index, { sets: event.target.value === '' ? Number.NaN : Number(event.target.value) })} /></label>
                      <label className="field-label">Target<input maxLength={60} value={exercise.target} placeholder={exercise.mode === 'timed' ? '20 sec' : '8–12 reps'} onChange={event => patchExercise(index, { target: event.target.value })} /></label>
                      {exercise.mode !== 'timed' && !exercise.measurement && <label className="field-label">Starting weight · kg{exercise.loadBasis === 'per-hand' ? ' per hand' : ''}<DecimalWeightInput value={exercise.defaultKg ?? null} placeholder={exercise.mode === 'bodyweight' ? 'BW' : 'Optional'} label={`${exercise.name} starting weight in kilograms`} onValidityChange={() => { /* Keep invalid drafts blocked even when a row collapses. */ }} onChange={(defaultKg, valid) => { patchExercise(index, { defaultKg }); valid ? invalidWeights.current.delete(exercise.key) : invalidWeights.current.add(exercise.key); }} /></label>}
                      <label className="field-label">Rest · sec<input type="number" inputMode="numeric" min={0} max={600} step={15} value={Number.isFinite(exercise.rest) ? exercise.rest : ''} onChange={event => patchExercise(index, { rest: event.target.value === '' ? Number.NaN : Number(event.target.value) })} /></label>
                    </div>
                    {!pair && !exercise.seriesRole && !exercise.preparationOnly && !exercise.measurement && !exercise.quantityUnit &&
                      exercise.mode === 'weight' && exercise.sets >= 2 && !/complex pair/i.test(exercise.group) &&
                      <button type="button" className="text-button" disabled={draft.exercises.length >= 40 || invalidWeights.current.has(exercise.key)}
                        onClick={() => {
                          if (!PlanDaySchema.shape.exercises.safeParse(draft.exercises).success) { setError('Check exercise values before splitting.'); return; }
                          setDraft(splitWorkingSets(draft, exercise.key));
                          setEditingIndex(index + 1);
                        }}>Split into 1 top set + {exercise.sets - 1} back-off</button>}
                    {exercise.seriesRole === 'back-off' && <p className="small-note">Choose a lighter starting weight and adjust the target. Each block keeps separate history.</p>}
                    <details className="builder-exercise-options" open={exercise.group === 'Custom' || undefined}>
                      <summary>More options</summary>
                      <div className="builder-prescription-grid">
                        <label className="field-label">Movement<input maxLength={120} value={exercise.name} onChange={event => patchExercise(index, { name: event.target.value, loadBasis: /dumbbell/i.test(event.target.value) ? 'per-hand' : undefined })} /></label>
                        <label className="field-label">Equipment label · optional<input maxLength={80} value={exercise.equipmentLabel ?? ''} autoComplete="off" placeholder="e.g. Technogym Chest Press" onChange={event => patchExercise(index, { equipmentLabel: event.target.value || undefined })} /></label>
                        <label className="field-label">Target RPE<input type="number" inputMode="decimal" min={1} max={10} step={0.5} placeholder="Optional" value={exercise.targetRpe ?? ''} onChange={event => patchExercise(index, { targetRir: undefined, targetRpe: event.target.value === '' ? undefined : Number(event.target.value) })} /></label>
                        <label className="field-label">Target RIR<input type="number" inputMode="decimal" min={0} max={10} step={0.5} placeholder="Optional" value={exercise.targetRir ?? ''} onChange={event => patchExercise(index, { targetRpe: undefined, targetRir: event.target.value === '' ? undefined : Number(event.target.value) })} /></label>
                        <label className="field-label">Logging<select value={exercise.mode} onChange={event => patchExercise(index, { mode: event.target.value as PlanExercise['mode'], quantityUnit: undefined })}><option value="weight">Weight + reps</option><option value="bodyweight">Bodyweight + reps</option><option value="timed">Time</option></select></label>
                      </div>
                      <p className="small-note">Use one effort target. RIR means reps left. RPE 10 means maximum effort. Editing either clears the other.</p>
                      {pair ? <>
                        <label className="field-label">Rest after both · sec<input type="number" inputMode="numeric" min={0} max={600} value={Number.isFinite(pair.restAfterRound) ? pair.restAfterRound : ''} onChange={event => setPair(index, event.target.valueAsNumber)} /></label>
                        <button type="button" className="text-button" onClick={() => setPair(index, null)}>Unlink superset</button>
                      </> : partner && !partner.superset && !/complex pair/i.test(exercise.group + partner.group) &&
                        <button type="button" className="text-button" onClick={() => setPair(index, Math.max(exercise.rest, partner.rest))}>Pair with {partner.name} · superset</button>}
                      <label className="field-label">Technique / pairing notes<textarea maxLength={500} rows={2} value={exercise.cue ?? ''} onChange={event => patchExercise(index, { cue: event.target.value })} /></label>
                      <label className="builder-check"><input type="checkbox" checked={exercise.perSide} onChange={event => patchExercise(index, { perSide: event.target.checked })} />Reps / time are per side</label>
                    </details>
                    <div className="builder-exercise-actions">
                      <button className="text-button" type="button" onClick={() => { setReplaceIndex(index); setLibraryOpen(true); }}><RefreshCw size={16} /> Replace</button>
                      <div className="builder-order-actions"><button className="icon-button" type="button" aria-label={`Move ${exercise.name} up`} disabled={index === 0} onClick={() => moveExercise(index, -1)}><ArrowUp size={18} /></button><button className="icon-button" type="button" aria-label={`Move ${exercise.name} down`} disabled={index === draft.exercises.length - 1} onClick={() => moveExercise(index, 1)}><ArrowDown size={18} /></button></div>
                      <button className="icon-button builder-remove" type="button" aria-label={`Remove ${exercise.name}`} onClick={() => { invalidWeights.current.delete(exercise.key); setDraft(current => removePlanExercise(current, exercise.key)); setEditingIndex(null); }}><Trash2 size={17} /></button>
                    </div>
                  </div>}
                </li>;
              })}
            </ol>
            <button className="btn secondary full builder-add" type="button" disabled={draft.exercises.length >= 40} onClick={() => { setReplaceIndex(null); setLibraryOpen(true); }}><Plus size={18} /> Add exercise</button>
            <details className="builder-session-options"><summary>Session details</summary><p className="small-note">{manualBudget ? 'Planned minutes are a manual budget.' : 'Estimate includes working sets, rests and a minute per setup. Allow extra time for warm-up.'}</p>{manualBudget && <button type="button" className="text-button" onClick={() => setManualBudget(false)}>Estimate from exercises</button>}<div className="builder-prescription-grid"><label className="field-label">Planned minutes<input type="number" inputMode="numeric" min={1} max={600} value={Number.isFinite(minutes) ? minutes : ''} onChange={event => { setManualBudget(true); setDraft(current => ({ ...current, minutes: event.target.valueAsNumber })); }} /></label><label className="field-label">Session type<select value={draft.kind} onChange={event => setDraft(current => ({ ...current, kind: event.target.value as PlanDay['kind'] }))}><option value="strength">Gym</option><option value="sport">Volleyball</option><option value="recovery">Recovery</option></select></label></div><label className="field-label">Session note<textarea maxLength={500} rows={2} value={draft.note} onChange={event => setDraft(current => ({ ...current, note: event.target.value }))} /></label></details>
          </fieldset>
          <div className="builder-save">
            {error && <p className="builder-error" role="alert">{error}</p>}
            <button className="btn full" type="submit" disabled={busy}>{busy ? pendingAction === 'start' ? 'Starting…' : 'Saving…' : startIsPrimary && onStart ? startLabel : submitLabel}</button>
            {onStart && <button className="text-button builder-secondary-action" type="button" disabled={busy}
              onClick={() => void save(startIsPrimary ? 'save' : 'start')}>{startIsPrimary ? submitLabel : startLabel}</button>}
          </div>
        </form>
      </DialogContent>
    </Dialog>
    <ExerciseLibrarySheet availableEquipment={availableEquipment} open={open && libraryOpen} onOpenChange={setLibraryOpen} onSelect={item => selectExercise(toPlanExercise(item))} quickAdd={replaceIndex === null} capacity={40 - draft.exercises.length}
      onBatchAdd={items => {
        setDraft(current => items.reduce((plan, item) => addPlanExercise(plan, toPlanExercise(item)), current));
        setEditingIndex(null); setLibraryOpen(false); setError('');
      }}
      onCreate={replaceIndex !== null ? undefined : name => {
        const id = 'custom-' + crypto.randomUUID();
        selectExercise({ key: id, exerciseId: id, name, group: 'Custom', sets: 3, rest: 90, target: '8–12 reps', mode: 'weight', perSide: false });
      }} recentExercises={recentExercises} replacementFor={replaceIndex === null ? undefined : draft.exercises[replaceIndex]} title={replaceIndex === null ? 'Add exercise' : 'Replace exercise'} />
  </>;
}

export default WorkoutBuilder;
