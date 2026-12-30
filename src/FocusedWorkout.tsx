import { recentSetups } from './strength-context';
import { scoped } from './pilot.ts';
import { protectWorkoutTaps } from './workout-safety';
import { SetActions, type SetActionsProps, type RampSet } from './SetActions';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { RefreshCw, Check, ChevronRight, ChevronDown, Focus, ListChecks, Ellipsis, Minus, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { DecimalWeightInput } from './DecimalWeightInput';
import { ExerciseGuide } from './ExerciseGuideTrigger';
import { measurementLabel } from './domain';
import { TimedSetControls } from './TimedSetControls';
import type { TimedSetAction } from './timed-sets';
import { findTrainingPair, firstUnfinishedStep, nextStepAfterCompletion, restAfterCompletedSet, type SupersetLink } from './training-flow';
import './focused-workout.css';
import { findLibraryExercise, needsMachineLabel } from './exercise-library';
import type { ProgressionContext } from './performance-insights';
import { useExerciseProgression } from './useExerciseProgression';
import { ProgressionCue } from './ProgressionCue';
import type { ReportSession } from './weekly-report';
import { completedSetCue, setQualityCue } from './set-encouragement';
import { reuseFromMatch } from './workout-reuse';
import type { PreviousPerformance } from './history-cache';
import { CompletionIntentGate, type CompletionIntent, type SetCompletionTarget } from './set-completion';
import { formatPreviousSet } from './previous-performance';
import { SetCoach, type PainAction } from './SetCoach';
import type { SetTarget } from './adaptive-coach';
import { QuickWorkoutLog } from './QuickWorkoutLog';
import { EquipmentLabelEditor } from './EquipmentLabel';
import { exerciseInputKind, hasRecordedLoad, measuredSprintSeconds } from './exercise-input';
import { lastSetSuggestion, type SetInputSources } from './set-autofill';
import { ReactionCue } from './ReactionCue';
import { exerciseLoadIncrement, adjustedWorkoutLoad } from './workout-input-steps';
import { LoadStepControl } from './LoadStepControl';

export interface FocusedSetLog {
  skipped?: boolean;
  coach?: SetTarget;
  formBreak?: boolean;
  originalSetIndex?: number;
  id: string;
  kg: number | null;
  reps: number | null;
  seconds: number | null;
  rir: number | null;
  done: boolean;
  measurementCm?: number | null;
  inputSources?: SetInputSources;
}

export interface FocusedExercise {
  rampSets?: RampSet[];
  stoppedForPain?: boolean;
  painReview?: boolean;
  key: string;
  name: string;
  group: string;
  target: string;
  mode: 'weight' | 'bodyweight' | 'timed';
  rest: number;
  perSide: boolean;
  cue?: string;
  measurement?: 'touch' | 'height' | 'distance';
  logs: FocusedSetLog[];
  elapsedMs: number;
  runningSince: number | null;
  timerSetId?: string | null;
  exerciseId?: string;
  targetRpe?: number;
  targetRir?: number;
  quantityUnit?: 'm';
  prescribedDistanceM?: number;
  section?: string;
  restRange?: string;
  benefit?: string;
  superset?: SupersetLink;
  preparationOnly?: boolean;
  loadBasis?: 'per-hand';
  seriesRole?: 'top' | 'back-off';
  defaultKg?: number | null;
  equipmentLabel?: string;
  loadIncrementKg?: number;
}

export interface FocusedWorkoutProps extends SetActionsProps {
  onEndRest?: () => void;
  onFinish?: () => void;
  onPain?: PainAction;
  sessionId: string;
  editing?: boolean;
  exercises: FocusedExercise[];
  now: number;
  previous: (exercise: FocusedExercise, index: number) => PreviousPerformance | null;
  onSet: (exerciseKey: string, setId: string, patch: Partial<FocusedSetLog>) => void;
  onDone: (exerciseKey: string, setId: string, done: boolean, intent?: CompletionIntent) => boolean;
  onUndoLast?: () => boolean;
  canUndoLast?: boolean;
  lastCompletedTarget?: { exerciseKey: string; setId: string };
  resolvedRestOwner?: SetCompletionTarget | null;
  onTimer: (exerciseKey: string, options?: TimedSetAction) => void;
  renderAllSets: (exercise: FocusedExercise, index: number) => ReactNode;
  sessions?: readonly ReportSession[];
  date?: string;
  context?: ProgressionContext;
  coaching?: ReportSession['coaching'];
  onReplace?: (key: string) => void;
  onExerciseAction?: (key: string) => void;
  athleteMode?: boolean;
  onEquipmentChange?: (exerciseKey: string, label: string | undefined) => Promise<boolean | void> | boolean | void;
  onLoadIncrementChange?: (exerciseKey: string, increment: number) => unknown;
}

const amount = (raw: string, maximum: number) => raw.trim() === ''
  ? null : Math.min(maximum, Math.max(0, Number(raw.replace(',', '.')) || 0));
const EMPTY_HISTORY: readonly ReportSession[] = Object.freeze([]);

/** The existing session mutations remain the only source of workout data. */
export function FocusedWorkout({ onEndRest, onFinish, onRampChange, onAddSet, onPain, sessionId, editing = false, exercises, now, previous, onSet, onDone, onUndoLast, canUndoLast = false, lastCompletedTarget, resolvedRestOwner, onTimer, renderAllSets, sessions = EMPTY_HISTORY, date = new Date().toISOString().slice(0, 10), context, coaching, onReplace, onExerciseAction, athleteMode = true, onEquipmentChange, onLoadIncrementChange }: FocusedWorkoutProps) {
  useEffect(protectWorkoutTaps, []);
  const [savedView] = useState(() => {
    try {
      const row = JSON.parse(localStorage.getItem(scoped('setline.active-view')) ?? 'null');
      if (!editing && row?.sessionId === sessionId && exercises.some(item => item.key === row.exerciseKey &&
          !item.stoppedForPain && item.logs.some(log => log.id === row.setId && !log.skipped && !log.done)))
        return { exerciseKey: String(row.exerciseKey), setId: String(row.setId), quick: row.layout === 'quick' };
      if (!editing && row?.sessionId === sessionId && row.layout === 'quick') return { quick: true };
    } catch { /* Optional display state only. */ }
    return null;
  });
  const initialStep = savedView?.setId ? savedView : firstUnfinishedStep(exercises);
  const initialExercise = exercises.find(exercise => exercise.key === initialStep?.exerciseKey) ?? exercises[0];
  const [exerciseKey, setExerciseKey] = useState(initialExercise?.key);
  const [setId, setSetId] = useState<string | null>(initialStep?.setId ?? null);
  const [allSetsOpen, setAllSetsOpen] = useState(false);
  const [movementsOpen, setMovementsOpen] = useState(false);
  const [reuseRevision, setReuseRevision] = useState(0);
  const [undoActivation, setUndoActivation] = useState<{ exerciseKey: string; setId: string; version: number } | null>(null);
  const [layout, setLayout] = useState<'focus' | 'quick'>(savedView?.quick ? 'quick' : 'focus');
  const [equipmentTarget, setEquipmentTarget] = useState<string | null>(null);
  const [bodyweightLoadShown, setBodyweightLoadShown] = useState(() => new Set<string>());
  const [setFeedback, setSetFeedback] = useState<{ id: string; text: string; receipt: string } | null>(null);
  const [, updateCompletionState] = useState(0);
  const initialTarget = initialExercise && (initialStep?.setId ?? initialExercise.logs[0]?.id);
  const [completionGate] = useState(() => new CompletionIntentGate(initialExercise && initialTarget
    ? { sessionId, exerciseKey: initialExercise.key, setId: initialTarget } : undefined));
  const invalidWeightInputs = useRef(new Set<string>());
  const pendingCompletion = useRef<{ exerciseKey: string; setId: string } | null>(null);
  const movementList = useRef<HTMLDetailsElement>(null);
  const exerciseCard = useRef<HTMLElement | null>(null);
  const workoutPane = useRef<HTMLDivElement | null>(null);
  const shownExercise = useRef(exerciseKey);

  useEffect(() => {
    if (!setFeedback) return;
    const timeout = window.setTimeout(() => setSetFeedback(null), 3500);
    return () => window.clearTimeout(timeout);
  }, [setFeedback]);

  useEffect(() => {
    if (shownExercise.current === exerciseKey) return;
    shownExercise.current = exerciseKey;
    const top = exerciseCard.current?.getBoundingClientRect().top;
    if (top != null && top >= 0 && top < innerHeight / 3) return;
    exerciseCard.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [exerciseKey]);

  useEffect(() => {
    const first = initialStep;
    setExerciseKey(first?.exerciseKey ?? exercises[0]?.key);
    setSetId(first?.setId ?? null);
    setAllSetsOpen(false);
    setSetFeedback(null);
    setUndoActivation(null);
    pendingCompletion.current = null;
    const exercise = exercises.find(entry => entry.key === first?.exerciseKey) ?? exercises[0];
    const targetId = first?.setId ?? exercise?.logs[0]?.id;
    completionGate.reset(exercise && targetId ? { sessionId, exerciseKey: exercise.key, setId: targetId } : undefined);
    updateCompletionState(value => value + 1);
    invalidWeightInputs.current.clear();
    setLayout(savedView?.quick ? 'quick' : 'focus');
    setEquipmentTarget(null);
    setBodyweightLoadShown(new Set());
    // The parent keys this component by session ID.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  useEffect(() => {
    if (editing) {
      pendingCompletion.current = null;
      return;
    }
    const pending = pendingCompletion.current;
    if (!pending) return;
    const index = exercises.findIndex((exercise) => exercise.key === pending.exerciseKey);
    const current = exercises[index];
    const completed = current?.logs.find((log) => log.id === pending.setId);
    if (!completed?.done) return;
    pendingCompletion.current = null;
    const next = nextStepAfterCompletion(exercises, current.key, completed.id);
    const nextMovement = exercises.find(entry => entry.key === next?.exerciseKey);
    const pair = findTrainingPair(exercises, current.key);
    const nextInPair = pair && nextMovement && nextMovement.key !== current.key
      && findTrainingPair(exercises, nextMovement.key)?.startIndex === pair.startIndex
      ? nextMovement.name : undefined;
    const completedIndex = current.logs.findIndex(entry => entry.id === completed.id);
    const prior = previous(current, completed.originalSetIndex ?? completedIndex);
    setSetFeedback({
      id: `${current.key}-${completed.id}`,
      receipt: `${current.name} · Set ${completedIndex + 1} recorded${formatPreviousSet(current, completed) ? ` · ${formatPreviousSet(current, completed)}` : ''}`,
      text: completedSetCue({
        exercise: { ...current, category: findLibraryExercise(current)?.category }, completed, previous: prior?.log,
        previousMeasurement: prior?.exercise.measurement,
        setNumber: completedIndex + 1, totalSets: current.logs.length,
        allDone: exercises.every(entry => entry.logs.every(entry => entry.done)),
        movementDone: current.logs.every(entry => entry.done), nextInPair,
        hasRest: restAfterCompletedSet(exercises, current.key, completed.id) > 0,
        easeBack: context?.lowFatigueSession || context?.readiness?.energy === 'low'
          || context?.readiness?.soreness === 'high',
      }),
    });
    if (next) {
      setExerciseKey(next.exerciseKey);
      setSetId(next.setId);
    }
  }, [context, editing, exercises, onSet, previous]);

  // The rest dock is fixed on phones. Only nudge a covered in-view action
  // when its dock appears, never chase the user while they read other sets.
  useEffect(() => {
    if ((!setFeedback && !resolvedRestOwner) || window.matchMedia('(min-width:1024px)').matches) return;
    const frame = requestAnimationFrame(() => {
      if (document.documentElement.dataset.keyboardOpen === 'true') return;
      const button = exerciseCard.current?.querySelector('.focused-complete-set')?.getBoundingClientRect();
      const dock = document.querySelector('.rest-floating, .rest-finished')?.getBoundingClientRect();
      const above = exerciseCard.current?.querySelector('.focused-complete-set')?.previousElementSibling?.getBoundingClientRect();
      if (above && button && dock && button.top < dock.bottom && above.bottom > button.top + 1) {
        window.scrollBy({ top: above.bottom - button.top, behavior: 'instant' });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [setFeedback?.id, resolvedRestOwner, !!onEndRest]);

  // Consume the app's rest event once, never an arbitrary rerender or elapsed
  // timeout. Keep the existing intent if the athlete already edited the set.
  const releaseNextSet = useEffectEvent((owner: SetCompletionTarget) => {
    if (editing || owner.sessionId !== sessionId || lastCompletedTarget?.exerciseKey !== owner.exerciseKey
      || lastCompletedTarget.setId !== owner.setId) return;
    const next = nextStepAfterCompletion(exercises, owner.exerciseKey, owner.setId);
    if (!next || next.exerciseKey !== exerciseKey || next.setId !== setId) return;
    if (!completionGate.isArmed({ sessionId, exerciseKey, setId })) armSet(exerciseKey, setId);
  });
  useEffect(() => {
    if (resolvedRestOwner) releaseNextSet(resolvedRestOwner);
  }, [resolvedRestOwner]);

  const lastIndex = useRef(0);
  const position = exercises.findIndex(item => item.key === exerciseKey);
  const exerciseIndex = position < 0 ? Math.max(0, Math.min(lastIndex.current, exercises.length - 1)) : position;
  const exercise = exercises[exerciseIndex] ?? initialExercise;
  useEffect(() => {
    if (!exercise) return;
    lastIndex.current = exerciseIndex;
    if (position < 0 || setId && !exercise.logs.some(row => row.id === setId)) {
      selectExercise(exercise);
      return;
    }
    if (!editing) {
      const selected = exercise.logs.find(row => row.id === setId && !row.done && !row.skipped)
        ?? exercise.logs.find(row => !row.done && !row.skipped);
      try {
        localStorage.setItem(scoped('setline.active-view'), JSON.stringify({ sessionId, layout, exerciseKey, setId: selected?.id }));
      } catch { /* Display preferences must never block saving. */ }
    }
  }, [sessionId, editing, exerciseIndex, exerciseKey, position, setId, exercise, layout]);
  useEffect(() => {
    if (!savedView?.quick) return;
    const selected = workoutPane.current?.querySelector('[data-set-key="' + CSS.escape(initialStep?.setId ?? '') + '"]');
    const bounds = selected?.getBoundingClientRect();
    if (bounds && (bounds.top < 80 || bounds.bottom > innerHeight - 130)) {
      selected?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
  }, [savedView]);

  const recommendation = useExerciseProgression(exercise, sessions, date, context);
  if (!exercise || !recommendation) return null;
  const log = exercise.logs.find((entry) => entry.id === setId)
    ?? exercise.logs.find((entry) => !entry.done && !entry.skipped) ?? exercise.logs[0];
  if (!log) return null;
  const target = { sessionId, exerciseKey: exercise.key, setId: log.id };
  const completionReady = completionGate.isArmed(target);
  const setIndex = exercise.logs.findIndex((entry) => entry.id === log.id);
  const prior = previous(exercise, log.originalSetIndex ?? setIndex);
  const coached = !!log.coach && !editing;
  const previousMetric = !coached && formatPreviousSet(exercise, prior?.log);
  const reuse = !editing && !log.done ? reuseFromMatch(exercise, prior,
    invalidWeightInputs.current.has(log.id) ? { reps: log.inputSources?.reps } : log.inputSources) : null;
  const lastSet = !editing && !log.done ? lastSetSuggestion(exercise, log.id) : null;
  const canCopyLast = lastSet && (lastSet.patch.kg !== log.kg || lastSet.patch.reps !== log.reps);
  const hasLastSetSuggestion = !log.done && Object.values(log.inputSources ?? {}).includes('last-set');
  // Explicitly accepting the displayed pair is an intent for this row only.
  // Never transfer a generic Complete click or keyboard repeat to another set.
  const acceptTarget = !!(log.coach && !exercise.painReview && !exercise.stoppedForPain &&
    log.coach.kg === log.kg && log.coach.reps === log.reps && lastSet?.patch.kg && log.kg && log.kg <= lastSet.patch.kg &&
    !exercise.superset && !exercise.preparationOnly && !['quality','baseline'].includes(log.coach.reason));
  const acceptRepeat = !completionReady && !editing && !log.done && !log.skipped && (acceptTarget ||
    (!log.coach && hasLastSetSuggestion && !canCopyLast)) && exercise.mode === 'weight' && !exercise.measurement && !exercise.quantityUnit &&
    log.kg != null && log.kg > 0 && !!log.reps && lastSet;
  const libraryExercise = findLibraryExercise(exercise);
  const qualityCue = setQualityCue({ ...exercise, category: libraryExercise?.category },
    exercise.preparationOnly || recommendation.kind === 'reduce' || context?.lowFatigueSession
      || context?.readiness?.energy === 'low' || context?.readiness?.soreness === 'high');
  const weightStep = exerciseLoadIncrement(exercise);
  const pair = findTrainingPair(exercises, exercise.key);
  const rounds = pair?.pairedRounds ?? 0;
  const pairedSet = pair && (pair.kind === 'complex' || setIndex < pair.pairedRounds);
  const allDone = exercises.every((entry) => entry.logs.every((entry) => entry.done));
  const anticipated = nextStepAfterCompletion(exercises.map(entry => entry.key === exercise.key
    ? { ...entry, logs: entry.logs.map(set => set.id === log.id ? { ...set, done: true } : set) } : entry), exercise.key, log.id);
  const nextExercise = exercises.find(entry => entry.key === anticipated?.exerciseKey);
  const equipmentExercise = exercises.find(entry => entry.key === equipmentTarget);
  const inputKind = exerciseInputKind(exercise);
  const optionalLoad = inputKind === 'bodyweight' || inputKind === 'duration'
    || (inputKind === 'distance' && (bodyweightLoadShown.has(exercise.key) || hasRecordedLoad(exercise.logs)));
  const showWeight = inputKind === 'weight' || (optionalLoad
    && (bodyweightLoadShown.has(exercise.key) || hasRecordedLoad(exercise.logs)));

  function pauseMovementTimer() {
    const running = exercises.find(entry => entry.runningSince != null);
    if (running) onTimer(running.key, running.timerSetId
      ? { action: 'pause', setId: running.timerSetId } : undefined);
  }

  function selectExercise(entry: FocusedExercise) {
    pauseMovementTimer();
    pendingCompletion.current = null;
    setExerciseKey(entry.key);
    setSetId(null);
    setAllSetsOpen(false);
    setMovementsOpen(false);
    setSetFeedback(null);
    const selected = entry.logs.find(set => !set.done && !set.skipped) ?? entry.logs[0];
    if (selected) armSet(entry.key, selected.id);
  }

  function skipSet(entry: FocusedExercise, row: FocusedSetLog) {
    if (row.done) return;
    pauseMovementTimer();
    pendingCompletion.current = null;
    setSetFeedback(null);
    const next = !row.skipped && nextStepAfterCompletion(exercises.map(item => item !== entry ? item :
      { ...item, logs: item.logs.map(set => set !== row ? set : { ...set, done: true }) }), entry.key, row.id);
    onSet(entry.key, row.id, { skipped: !row.skipped });
    const selection = next || { exerciseKey: entry.key, setId: row.id };
    setExerciseKey(selection.exerciseKey); setSetId(selection.setId); armSet(selection.exerciseKey, selection.setId);
  }
  const actions = { onAddSet, onRampChange, onSkipSet: editing ? undefined : skipSet };

  function selectWorkspaceExercise(entry: FocusedExercise) {
    // The compact Focus input owns its unfinished decimal draft. Keep it mounted
    // until corrected; Quick Log keeps every row mounted while navigating.
    if (layout === 'focus' && invalidWeightInputs.current.size) {
      toast.error('Correct the invalid weight before changing exercises.');
      return;
    }
    selectExercise(entry);
    if (layout === 'quick') {
      const index = exercises.findIndex(exercise => exercise.key === entry.key);
      workoutPane.current?.querySelectorAll<HTMLElement>('.quick-exercise')[index]
        ?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function armSet(key: string, id: string) {
    completionGate.arm({ sessionId, exerciseKey: key, setId: id });
    updateCompletionState(value => value + 1);
  }

  function revealAddedLoad() {
    setBodyweightLoadShown(current => new Set(current).add(exercise.key));
  }

  function editSet(patch: Partial<FocusedSetLog>) {
    // Keep a revealed field mounted when a positive load is cleared or invalid.
    // Unmounting DecimalWeightInput would discard its visible draft and guard.
    if (optionalLoad && Object.hasOwn(patch, 'kg')) revealAddedLoad();
    // An actual input/stepper/reuse action deliberately selects this set.
    // Automatic selection and parent rerenders never call this function.
    armSet(exercise.key, log.id);
    onSet(exercise.key, log.id, patch);
  }

  const rirButtons = (<div className="focused-rir" role="group" aria-label="Quick reps in reserve">
                <span>Reps in reserve · optional <button type="button" className="focused-rir-clear" aria-label="Clear reps in reserve" aria-pressed={log.rir == null} onClick={() => editSet({ rir: null })}>Clear</button></span>
                <div>{[0, 1, 2, 3, 4, 5].map(rir => <button key={rir} type="button" aria-label={`${rir} reps in reserve`} aria-pressed={log.rir === rir}
                  onClick={() => editSet({ rir })}>{rir}</button>)}</div>
              </div>);

  function stepWeight(direction: -1 | 1) {
    if (invalidWeightInputs.current.has(log.id)) {
      toast.error('Correct the weight before using the adjustment buttons.'); return;
    }
    editSet({ kg: adjustedWorkoutLoad(log.kg, direction, weightStep) });
  }

  function applyRecommendation() {
    if (log.done) return;
    if (recommendation.kg !== undefined) {
      invalidWeightInputs.current.delete(log.id);
      setReuseRevision(value => value + 1);
    }
    editSet({ ...(recommendation.kg !== undefined ? { kg: recommendation.kg } : {}),
      ...(recommendation.reps !== undefined ? { reps: recommendation.reps } : {}) });
  }

  function completeSet() {
    if (invalidWeightInputs.current.has(log.id)) {
      toast.error('Enter a weight between 0 and 2,000 kg using . or ,');
      return;
    }
    const intent = completionGate.claim(target);
    if (!intent) return;
    updateCompletionState(value => value + 1);
    if (log.done) setSetFeedback(null);
    if (!editing && !log.done) pendingCompletion.current = { exerciseKey: exercise.key, setId: log.id };
    if (!onDone(exercise.key, log.id, !log.done, intent)) {
      pendingCompletion.current = null;
      armSet(exercise.key, log.id);
    }
  }

  function undoLastSet(): boolean {
    const undoTarget = lastCompletedTarget;
    if (!onUndoLast?.()) return false;
    pendingCompletion.current = null;
    // Undo is an explicit new intent for that exact set. Re-recording it should
    // not need an extra Ready tap; auto-advance still never arms the next set.
    completionGate.reset(undoTarget ? { sessionId, ...undoTarget } : undefined);
    updateCompletionState(value => value + 1);
    setSetFeedback(null);
    if (undoTarget) {
      setExerciseKey(undoTarget.exerciseKey);
      setSetId(undoTarget.setId);
      setUndoActivation(previous => ({ exerciseKey: undoTarget.exerciseKey, setId: undoTarget.setId, version: (previous?.version ?? 0) + 1 }));
    }
    return true;
  }

  function changeLayout(next: 'focus' | 'quick') {
    if (layout === next) return;
    if (invalidWeightInputs.current.size) {
      toast.error('Correct the invalid weight before changing the logging view.');
      return;
    }
    pendingCompletion.current = null;
    setLayout(next);
  }

  function selectQuickSet(key: string, id: string) {
    pendingCompletion.current = null;
    setExerciseKey(key);
    setSetId(id);
    armSet(key, id);
  }

  const noAddedLoad = showWeight && log.kg == null && <button type="button" className="zero-load" onClick={() => { invalidWeightInputs.current.delete(log.id); setReuseRevision(value => value + 1); editSet({ kg: 0 }); }}>Use 0 kg</button>;
  const weightField = showWeight && <div className="focused-set-field">
    <span>{optionalLoad ? 'Added weight' : 'Weight'} <small>{exercise.loadBasis === 'per-hand' ? 'kg / hand' : /dumbbell/i.test(exercise.name) ? 'kg · basis unknown' : 'kg'}</small></span>
    <div className="focused-number-stepper"><DecimalWeightInput key={log.id + reuseRevision} value={log.kg} placeholder={inputKind === 'bodyweight' ? 'BW' : '—'}
      label={`${exercise.name} set ${setIndex + 1} weight in kilograms`}
      onValidityChange={valid => valid ? invalidWeightInputs.current.delete(log.id) : invalidWeightInputs.current.add(log.id)}
      onChange={(kg, valid) => editSet({ kg, ...(!valid ? { done: false } : {}) })} />
      <div className="focused-number-stepper__actions">
        <button type="button" aria-label={`Decrease ${exercise.name} weight by ${weightStep} kg`} onClick={() => stepWeight(-1)}><Minus size={18} aria-hidden="true" /></button>
        <button type="button" aria-label={`Increase ${exercise.name} weight by ${weightStep} kg`} onClick={() => stepWeight(1)}><Plus size={18} aria-hidden="true" /></button>
      </div>
    </div>
  </div>;

  return (
    <div className="focused-workout" data-session-id={sessionId}>
      <div className="focused-workout__workspace">
      <nav className="focused-workout__navigator" aria-label="Workout exercises">
        <header><h2>This workout</h2><p>{exercises.length} {exercises.length === 1 ? 'exercise' : 'exercises'} · {exercises.reduce((sum, entry) => sum + entry.logs.filter(log => log.done).length, 0)} / {exercises.reduce((sum, entry) => sum + entry.logs.length, 0)} sets recorded</p></header>
        <ol>{exercises.map((entry, index) => {
          const completed = entry.logs.filter(log => log.done).length;
          return <li key={entry.key}>
            {entry.section && entry.section !== exercises[index - 1]?.section && <p className="focused-workout__section-label">{entry.section}</p>}
            <button type="button" aria-label={`Select ${entry.name}`} aria-pressed={entry.key === exercise.key}
              aria-current={entry.key === exercise.key ? 'step' : undefined} onClick={() => selectWorkspaceExercise(entry)}>
              <span className="focused-workout__exercise-number" aria-hidden="true">{completed === entry.logs.length ? <Check size={17} /> : String(index + 1).padStart(2, '0')}</span>
              <span className="focused-workout__exercise-copy"><strong>{entry.name}</strong><small>{entry.logs.length} × {entry.target}{entry.perSide ? ' / side' : ''}</small><small>{completed} / {entry.logs.length} sets recorded</small></span>
              {entry.key === exercise.key && <ChevronRight size={16} aria-hidden="true" />}
            </button>
          </li>;
        })}</ol>
      </nav>
      <div className="focused-workout__main" ref={workoutPane}>
      <div className="workout-layout-switch" role="group" aria-label="Workout logging layout">
        <button type="button" aria-pressed={layout === 'focus'} onClick={() => changeLayout('focus')}><Focus size={17} aria-hidden="true" />Focus</button>
        <button type="button" aria-pressed={layout === 'quick'} onClick={() => changeLayout('quick')}><ListChecks size={18} aria-hidden="true" />Quick Log</button>
      </div>
      {layout === 'quick' ? <QuickWorkoutLog onReplace={onReplace} coaching={coaching} {...actions} onPain={onPain} sessionId={sessionId} exercises={exercises} previous={previous} onSet={onSet} onDone={onDone}
        onTimer={onTimer} onSelect={selectQuickSet} onInvalidChange={(id, invalid) => { if (invalid) invalidWeightInputs.current.add(id); else invalidWeightInputs.current.delete(id); }}
        onEquipment={onEquipmentChange ? key => setEquipmentTarget(key) : undefined} onUndoLast={onUndoLast ? undoLastSet : undefined}
        canUndoLast={canUndoLast} undoActivation={undoActivation} athleteMode={athleteMode} now={now} editing={editing}
        onLoadIncrementChange={onLoadIncrementChange} sessions={sessions} date={date} context={context} /> : <>
      <section data-set-key={log.id} className="focused-exercise" aria-label="Current exercise" ref={exerciseCard}>
        <div className="focused-stage-topline">
          {allDone ? <span className="focused-finished" role="status" aria-label="All sets complete"><Check size={16} aria-hidden="true" />All sets complete</span> :
          <button type="button" className="focused-jump" aria-label={'Choose exercise, ' + (exerciseIndex + 1) + ' of ' + exercises.length}
            onClick={() => {
              setMovementsOpen(true);
              requestAnimationFrame(() => {
                const list = movementList.current;
                list?.querySelector('summary')?.focus({ preventScroll: true });
                list?.scrollIntoView({ block: 'start' });
              });
            }}>
            {exerciseIndex + 1} / {exercises.length}
            <ChevronDown size={16} aria-hidden="true" />
          </button>}
          <div className="focused-stage-tools">
            {!completionReady && !log.done && <button type="button" className="focused-exercise__text-action"
              onClick={() => { onEndRest?.(); armSet(exercise.key, log.id); }}
              title={onEndRest ? 'End rest early' : 'Review your next set'}
              aria-label={`Ready for ${exercise.name} set ${setIndex + 1}`}>{onEndRest ? 'End rest' : 'Ready'}</button>}
            {!editing && onUndoLast && <button type="button" className="icon-button" aria-label="Undo last set"
              disabled={!canUndoLast} onClick={undoLastSet}><RotateCcw size={18} aria-hidden="true" /></button>}
            <button type="button" className="focused-exercise__text-action" aria-expanded={allSetsOpen}
              onClick={() => { pendingCompletion.current = null; setAllSetsOpen(!allSetsOpen); }}>
              {allSetsOpen ? 'Current set' : 'All sets'}
            </button>
            {onReplace && !editing && exercise.logs.some(item => !item.done && !item.skipped) &&
              <button type="button" className="icon-button" aria-label={`Replace ${exercise.name}`} title="Replace exercise" onClick={() => onReplace(exercise.key)}><RefreshCw size={18} aria-hidden="true" /></button>}
            {onExerciseAction && <button type="button" className="icon-button" aria-label={`Options for ${exercise.name}`} onClick={() => onExerciseAction(exercise.key)}><Ellipsis size={22} aria-hidden="true" /></button>}
          </div>
        </div>
        <div className="focused-exercise-title"><h2 className="focused-exercise__name">{exercise.name}</h2></div>
        {!coached && exercise.key.startsWith('master-v10-') && exercise.cue && ['Speed', 'Power', 'Technique', 'Jump'].includes(exercise.group) &&
          <p className="small-note">{exercise.cue}</p>}
        {exercise.seriesRole && <p className="small-note">{exercise.seriesRole === 'top' ? 'Top set' : 'Back-off · use a lighter load'}</p>}
        {exercise.section && <p className="small-note" aria-label="Workout section">{exercise.section}</p>}
        {athleteMode && pair && pairedSet && <div className="focused-pair" role="group" aria-label={`${pair.kind === 'superset' ? 'Superset' : 'Complex pair'} ${pair.label}`}>
          <div className="focused-pair__heading">
            <span>{pair.kind === 'superset' ? 'Superset' : 'Complex'} {pair.label}</span><strong>Round {setIndex + 1} <span>of {rounds}</span></strong>
          </div>
          <div className="focused-pair__steps">{[pair.first, pair.second].map((entry, index) => {
            const roundLog = entry.logs[setIndex];
            return <button type="button" key={entry.key} aria-label={`View ${entry.name} in pair ${pair.label}`}
              aria-pressed={entry.key === exercise.key} disabled={!roundLog}
              onClick={() => { pauseMovementTimer(); pendingCompletion.current = null; setSetFeedback(null); setExerciseKey(entry.key); setSetId(roundLog?.id ?? null); setAllSetsOpen(false); if (roundLog) armSet(entry.key, roundLog.id); }}>
              <span className="focused-pair__position">{roundLog?.done ? <Check size={15} aria-hidden="true" /> : `${pair.label}${index + 1}`}</span>
              <span><strong>{entry.name}</strong></span>
              <span className="focused-pair__state">{entry.key === exercise.key ? 'Now' : roundLog?.done ? 'Done' : 'Next'}</span>
            </button>;
          })}</div>
          <p>{pair.kind === 'superset' ? `Move to the partner, then rest ${pair.restAfterRound} sec after the pair. Rest longer if needed.` : exercise.restRange ? `${exercise.restRange} rest before ${exercise.key === pair.first.key ? pair.second.name : setIndex + 1 < rounds ? 'the next round' : 'the next movement'}` : exercise.rest > 0 ? `${exercise.rest % 60 === 0 ? `${exercise.rest / 60} min` : `${exercise.rest} sec`} rest between steps` : 'Follow your planned rest'}</p>
        </div>}
        {athleteMode && pair?.kind === 'superset' && !pairedSet && <p className="small-note">Extra standalone set · keep your normal rest.</p>}
        {coached && <SetCoach trend={recommendation.trend} coaching={coaching} exercise={exercise} index={setIndex} prior={prior} onPain={onPain} />}
        {coached && (exercise.painReview || exercise.stoppedForPain) ? null : allSetsOpen ? (
          <div className="focused-workout__all-sets">{renderAllSets(exercise, Math.max(0, exerciseIndex))}</div>
        ) : (
          <>
            <div className="focused-working-set field-surface">
              <div className="focused-exercise__set-heading" hidden={coached}>
                {!coached && <div className="focused-exercise__set-position"><strong>Set {setIndex + 1} <span>of {exercise.logs.length}</span></strong>
                  <span className="focused-exercise__target">{exercise.target}{exercise.perSide ? ' / side' : ''}{athleteMode && exercise.targetRir != null ? ` · RIR ${exercise.targetRir}` : athleteMode && exercise.targetRpe ? ` · RPE ${exercise.targetRpe}` : ''}</span>
                  {!log.done && log.inputSources?.kg === 'default' && log.kg === exercise.defaultKg && <small>Planned load</small>}
                </div>}

              </div>
              {!coached && !log.done && exercise.mode === 'weight' && log.kg == null && !previousMetric &&
                <p className="load-start">Start light. Aim for {exercise.target} with {exercise.targetRir ?? 2} good reps left. Adjust one small step at a time.</p>}
              {exercise.mode === 'timed' ? <><TimedSetControls key={`${exercise.key}-${log.id}`} setId={log.id}
                seconds={log.seconds} target={exercise.target} exerciseKey={exercise.key} exerciseName={exercise.name}
                elapsedMs={exercise.elapsedMs} runningSince={exercise.runningSince} timerSetId={exercise.timerSetId ?? null}
                now={now} editing={editing} setNumber={setIndex + 1} done={log.done} prefill={completionReady}
                onInteraction={() => armSet(exercise.key, log.id)}
                onSecondsChange={seconds => onSet(exercise.key, log.id, { seconds })} onTimer={onTimer} />
                {weightField && <div className="focused-set-controls">{weightField}</div>}</> :
              <div className="focused-set-controls" key={`${exercise.key}-${log.id}`}>
                {weightField}
                <div className="focused-set-field">
                  <span>{exercise.quantityUnit === 'm' ? `Distance · m${exercise.perSide ? ' / side' : ''}` : 'Reps'}</span>
                  <div className="focused-number-stepper"><input className="set-input" type="number" min="0"
                    max={1000} step="1" inputMode="numeric" onFocus={event => event.currentTarget.select()}
                    placeholder={exercise.target.match(/\d+/)?.[0] ?? '0'}
                    aria-label={`${exercise.name} set ${setIndex + 1} ${exercise.quantityUnit === 'm' ? 'distance in metres' : 'reps'}`}
                    value={log.reps ?? ''}
                    onChange={(event) => {
                      const next = amount(event.target.value, 1000);
                      editSet({ reps: next == null ? null : Math.trunc(next) });
                    }} />
                    <div className="focused-number-stepper__actions">
                      <button type="button" aria-label={`Decrease ${exercise.name} ${exercise.quantityUnit ? 'distance' : 'reps'}`} onClick={() => editSet({ reps: Math.max(1, (log.reps ?? Number(exercise.target.match(/\d+/)?.[0] ?? 1)) - 1) })}><Minus size={18} aria-hidden="true" /></button>
                      <button type="button" aria-label={`Increase ${exercise.name} ${exercise.quantityUnit ? 'distance' : 'reps'}`} onClick={() => editSet({ reps: Math.min(1000, (log.reps ?? Number(exercise.target.match(/\d+/)?.[0] ?? 0)) + 1) })}><Plus size={18} aria-hidden="true" /></button>
                    </div>
                  </div>
                </div>
                {exercise.measurement && (
                  <div className="focused-set-field focused-set-field--measurement">
                    <span>{exercise.measurement === 'touch' ? 'Highest touch' : exercise.measurement === 'height' ? 'Jump height' : 'Distance'} <small>cm · optional</small></span>
                    <input className="set-input" type="number" min="0" max="1000" step="0.1" inputMode="decimal" placeholder="—"
                      aria-label={`${exercise.name} set ${setIndex + 1} ${measurementLabel(exercise)}`}
                      value={log.measurementCm ?? ''}
                      onChange={(event) => editSet({ measurementCm: amount(event.target.value, 1000) })} />
                  </div>
                )}
              </div>}
              {coached && exercise.mode !== 'timed' && !exercise.measurement && !exercise.quantityUnit &&
                (exercise.targetRir != null || exercise.mode === 'weight') && <div className="set-coach__effort">
                  {rirButtons}
                  <div className="set-form-feedback"><label><input type="checkbox" checked={!!log.formBreak} onChange={event => editSet({ formBreak: event.target.checked })} />Form broke down</label>{noAddedLoad}</div>
                </div>}

              {!coached && noAddedLoad}
              <button type="button" className={`btn focused-complete-set${acceptRepeat ? ' repeat-status' : ''}${log.done ? ' secondary' : ''}`}
                disabled={!completionReady || !!log.skipped}
                aria-label={`${log.done ? 'Undo' : 'Complete'} ${exercise.name} set ${setIndex + 1}`} onClick={completeSet}>
                {log.done ? <RotateCcw size={19} aria-hidden="true" /> : !acceptRepeat && <Check size={20} aria-hidden="true" />}
                {log.skipped ? 'Set skipped' : log.done ? 'Undo set' : acceptRepeat ? acceptTarget ? 'Edit or log target below' : (onEndRest ? 'Resting · edit or repeat below' : 'Edit or repeat below') : !completionReady && onEndRest ? 'Resting · end rest to log' : 'Complete set'}
              </button>
                {((!coached && previousMetric) || reuse || canCopyLast) && <div className="focused-set-reference">
                  {!coached && previousMetric && <span className="focused-exercise__previous">Previous · {prior?.session.date}{needsMachineLabel(exercise) ? ' · verify setup' : exercise.equipmentLabel && ' · ' + exercise.equipmentLabel}<b>{previousMetric}</b></span>}
                  {reuse && <button type="button" className="focused-reuse" aria-label={`Reuse previous ${exercise.name} set ${setIndex + 1} ${inputKind === 'distance' ? 'distance' : 'weights and reps'}`}
                    title={`Previous workout · ${reuse.date}`}
                    onClick={() => {
                      invalidWeightInputs.current.delete(log.id);
                      setReuseRevision(value => value + 1);
                      editSet(reuse.patch);
                    }}><RotateCcw size={15} aria-hidden="true" /><span>{!('kg' in reuse.patch) ? 'Use previous reps' : reuse.patch.reps == null ? 'Use previous weight' : 'Use previous'}</span></button>}
                  {canCopyLast && lastSet && <button type="button" className="focused-reuse"
                    aria-label={`Copy last completed ${exercise.name} set ${lastSet.sourceSetNumber} to set ${setIndex + 1}`}
                    title={`Current workout · ${lastSet.patch.kg == null ? 'Bodyweight' : `${lastSet.patch.kg} kg`} × ${lastSet.patch.reps}`}
                    onClick={() => {
                      invalidWeightInputs.current.delete(log.id);
                      setReuseRevision(value => value + 1);
                      editSet(lastSet.patch);
                    }}><RotateCcw size={15} aria-hidden="true" /><span>Use last set</span></button>}
                </div>}
              {acceptRepeat && <button type="button" className="btn repeat-last" key={log.id}
                aria-label={`${acceptTarget ? 'Log target' : 'Repeat'} ${exercise.name} set ${setIndex + 1} at ${log.kg} kg${exercise.loadBasis ? ' per hand' : ''} for ${log.reps} reps`}
                onKeyDown={event => { if (event.repeat) event.preventDefault(); }}
                onClick={() => { armSet(exercise.key, log.id); completeSet(); }}>
                <Check size={20} aria-hidden="true" />{acceptTarget ? 'Log' : 'Repeat'} {log.kg} kg{exercise.loadBasis ? '/hand' : ''} × {log.reps}{onEndRest ? ' now' : ''}
              </button>}
              {!acceptRepeat && hasLastSetSuggestion && <p className="focused-draft-suggestion" aria-label="Current set suggestion">{completionReady ? 'Last-set suggestion · editable' : onEndRest ? 'Last-set suggestion · finish or skip rest to log' : 'Last-set suggestion · review, then tap Ready'}</p>}
              {!editing && setFeedback && <p className="focused-completion-receipt" role="status" aria-label="Set completion" aria-atomic="true">
                <Check size={16} aria-hidden="true" /><span>{setFeedback.receipt}</span>
              </p>}
              {optionalLoad && !showWeight && <button type="button" className="focused-load-toggle text-button"
                aria-label={`Add weight to ${exercise.name}`} onClick={revealAddedLoad}>Add weight · optional</button>}
              <div className="focused-exercise__set-selector" role="group" aria-label={`Sets for ${exercise.name}`}>
                {exercise.logs.map((entry, index) => (
                  <button type="button" key={entry.id} className={`${entry.id === log.id ? ' is-current' : ''}${entry.done ? ' is-done' : ''}`}
                    aria-label={`View ${exercise.name} set ${index + 1}${entry.done ? ', complete' : ''}`}
                    aria-pressed={entry.id === log.id} onClick={() => { pauseMovementTimer(); pendingCompletion.current = null; setSetFeedback(null); setSetId(entry.id); armSet(exercise.key, entry.id); }}>
                    {entry.done ? <Check size={15} aria-hidden="true" /> : entry.skipped ? '–' : index + 1}
                  </button>
                ))}
              </div>
            </div>
            <SetActions {...actions} key={'actions-' + exercise.key} exercise={exercise} log={log} />
            {showWeight && onEquipmentChange && <button type="button" className="text-button equipment-reference"
              onClick={() => setEquipmentTarget(exercise.key)}>{exercise.equipmentLabel ? 'Setup · ' + exercise.equipmentLabel : 'Label your setup for future comparisons'}</button>}
            {!editing && onFinish && !firstUnfinishedStep(exercises) && <button className="btn full" type="button" onClick={onFinish}>Review &amp; finish</button>}
            <ExerciseGuide exercise={exercise} key={exercise.key} />
            <details className="focused-training-notes">
              <summary><span>Training notes</span><small>{exercise.equipmentLabel ?? 'Equipment & guidance'}</small><ChevronRight size={16} aria-hidden="true" /></summary>
              {!exercise.measurement && exercise.mode !== 'timed' && inputKind !== 'distance' && onEquipmentChange && <button type="button" className="focused-equipment-label text-button"
                aria-label={`Equipment for ${exercise.name}`} onClick={() => setEquipmentTarget(exercise.key)}>{exercise.equipmentLabel ?? 'Add equipment label'}</button>}
              {!onEquipmentChange && exercise.equipmentLabel && <p className="small-note">{exercise.equipmentLabel}</p>}
              {showWeight && onLoadIncrementChange && <LoadStepControl exercise={exercise} onChange={increment => onLoadIncrementChange(exercise.key, increment)} />}
              {(exercise.benefit || libraryExercise) && <p className="focused-exercise-benefit">{exercise.benefit ?? libraryExercise?.primaryBenefit}</p>}
              {exercise.restRange && <p className="small-note">Prescribed rest · {exercise.restRange}. The rest timer starts at {exercise.rest} sec and remains adjustable.</p>}
              {inputKind === 'distance' && exercise.prescribedDistanceM != null && <label className="field-label">Measured sprint time · optional
                <input className="set-input" type="number" min="0" max="86400" step="0.01" inputMode="decimal"
                  aria-label={`${exercise.name} set ${setIndex + 1} measured sprint seconds`} value={log.seconds ?? ''} placeholder="Not measured"
                  onChange={event => editSet({ seconds: measuredSprintSeconds(event.target.value) })} />
                <span className="small-note">Only enter an actual measured time. Use Sprint tests to keep the timing method with a comparable result.</span>
              </label>}
              {exercise.exerciseId === 'split-step-reaction' && <ReactionCue key={exercise.key} />}
              {!editing && <p className="focused-set-encouragement" role="status" aria-label="Set focus" aria-atomic="true"
                data-feedback={setFeedback ? 'complete' : 'ready'}>
                <span key={setFeedback?.id ?? `${exercise.key}-focus`}><strong>{setFeedback ? <Check className="focused-set-receipt" size={16} aria-hidden="true" /> : 'Coach'}</strong>{' · '}{setFeedback?.text ?? qualityCue}</span>
              </p>}
              {reuse && <p className="small-note">Previous workout · {reuse.date}. Only compatible values are copied. Complete this set when done.</p>}
            </details>
            {inputKind !== 'distance' && (!coached || !athleteMode) && <details className="focused-effort"><summary>{athleteMode ? 'Effort' : 'Effort & advanced'} <span>{log.rir == null ? 'Optional' : `${log.rir} reps in reserve`}</span></summary>
              {!coached && athleteMode && exercise.mode !== 'timed' && rirButtons}
              {!coached && <label className="field-label">Reps in reserve<input type="number" min="0" max="10" step="1" inputMode="numeric" aria-label={`${exercise.name} set ${setIndex + 1} reps in reserve`} value={log.rir ?? ''} onChange={event => editSet({ rir: event.target.value === '' ? null : Math.min(10, Math.max(0, Number(event.target.value))) })} /></label>}
              <p className="small-note">RIR: How many more reps you could complete.</p>
              {!athleteMode && <><p className="small-note">RPE: How hard the effort felt.{exercise.targetRpe ? ` Planned effort: ${exercise.targetRpe}.` : ''}</p>
                {pair && <p className="small-note">Complex Pair: Two linked exercises performed in a prescribed sequence.{pair ? ` Your ${pair.first.name} and ${pair.second.name} follow this sequence.` : ''}</p>}
                {!coached && !editing && ['load', 'reps', 'hold', 'reduce'].includes(recommendation.kind) && <ProgressionCue recommendation={recommendation} onApply={log.done ? undefined : applyRecommendation} />}
              </>}
            </details>}
            {athleteMode && !coached && !editing && ['load', 'reps', 'hold', 'reduce'].includes(recommendation.kind) && <ProgressionCue recommendation={recommendation} onApply={log.done ? undefined : applyRecommendation} />}
          </>
        )}
      </section>
      <details ref={movementList} className="focused-movements" open={movementsOpen} onToggle={(event) => setMovementsOpen(event.currentTarget.open)}>
        <summary><span>Movements</span><small>{exercises.filter((entry) => entry.logs.every((entry) => entry.done)).length} / {exercises.length} complete</small><ChevronRight size={17} aria-hidden="true" /></summary>
        <div className="focused-movements__list">
          {exercises.map((entry, index) => {
            const completed = entry.logs.filter((entry) => entry.done).length;
            return (
              <button type="button" key={entry.key} aria-label={`Train ${entry.name}`} aria-pressed={entry.key === exercise.key}
                className={entry.key === exercise.key ? 'is-current' : ''} onClick={() => {
                  selectWorkspaceExercise(entry);
                  if (!invalidWeightInputs.current.size) {
                    exerciseCard.current?.querySelector<HTMLButtonElement>('.focused-jump')?.focus({ preventScroll: true });
                    exerciseCard.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
                  }
                }}>
                <span className="focused-movements__number">{completed === entry.logs.length ? <Check size={17} aria-hidden="true" /> : String(index + 1).padStart(2, '0')}</span>
                <span><strong>{entry.name}</strong><small>{completed} / {entry.logs.length} sets</small></span><ChevronRight size={16} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </details>
      {nextExercise && <p className="focused-workout__next">{pair && findTrainingPair(exercises, nextExercise.key)?.startIndex === pair.startIndex
        ? pair.kind === 'superset' && (anticipated?.setIndex ?? 0) >= pair.pairedRounds ? 'Extra standalone set' : `Next in pair · round ${anticipated?.round}` : 'Up next'}<span>{nextExercise.name}</span></p>}
      </>}
      </div>
      </div>
      {equipmentExercise && onEquipmentChange && <EquipmentLabelEditor open onOpenChange={open => { if (!open) setEquipmentTarget(null); }}
        recent={recentSetups(equipmentExercise,sessions,date)} completed={equipmentExercise.logs.some(log=>log.done)} exerciseName={equipmentExercise.name} label={equipmentExercise.equipmentLabel}
        onSave={label => onEquipmentChange(equipmentExercise.key, label)} />}
    </div>
  );
}
