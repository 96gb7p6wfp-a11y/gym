import { StepTrack } from './components/design';
import { useRef, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui';
import type { ReadinessFlag } from './adaptive-coach';
import { readinessOptions, type PreWorkoutChoice, type PreWorkoutDecision } from './pre-workout';
import type { V10Option, V10Selection } from './v10-recovery';
import './pre-workout.css';

export interface PreWorkoutRecommendation {
  name: string;
  kind: 'strength' | 'sport' | 'recovery';
  exercises: number;
  sets: number;
  sessionId?: string;
  options?: V10Option[];
  choices?: import('./elite-program').EliteChoice[];
  contacts?: number;
  minutes?: number;
  priorities?: string[];
  cut?: string;
  detail?: string;
  changes?: { name: string; before: string; after: string }[];
}
function delta(before: string, after: string) {
  const clean = (line: string) => line.split(' · ').filter(item => item !== 'planned 0 kg' && !(item.startsWith('RPE ') && line.includes('RIR ')));
  const [a, b] = [clean(before), clean(after)];
  const changes = b.filter(value => !a.includes(value));
  const previousRest = a.find(v => /rest/i.test(v));
  const rest = changes.findIndex(v => /rest/i.test(v));
  if (previousRest && rest >= 0) changes[rest] = previousRest + ' → ' + changes[rest];
  return changes.join(' · ') || b.join(' · ');
}

export function PreWorkoutCheck({ strength, defaultMinutes = 0, schoolDay = false, adaptiveDefault = false, date, name, recoveryAdvice, disabled = false, guidanceLimited = false,
  onOpenChange, onReviewGuidance, originalReference, recommendation, onContinue }: {
  strength?: boolean; defaultMinutes?: number; schoolDay?: boolean; adaptiveDefault?: boolean;
  recoveryAdvice?: { pain?: boolean; detail: string; sunday: boolean; caution: boolean; skipExtras?: boolean };
  date: string; name: string; disabled?: boolean; guidanceLimited?: boolean;
  onOpenChange: (open: boolean) => void;
  onReviewGuidance?: () => void;
  originalReference?: Pick<PreWorkoutRecommendation, 'name' | 'exercises' | 'sets'> & { differsFromScheduled: boolean };
  recommendation: (decision: Exclude<PreWorkoutDecision, 'rest'>, fit: boolean, selection: V10Selection, flags: ReadinessFlag[], adaptive: boolean) => PreWorkoutRecommendation;
  onContinue: (choice: PreWorkoutChoice) => Promise<boolean>;
}) {
  const [adaptive, setAdaptive] = useState(adaptiveDefault);
  const [flags, setFlags] = useState<ReadinessFlag[]>([]);
  const [fit, setFit] = useState<boolean | null>(null);
  const [decision, setDecision] = useState<PreWorkoutDecision | null>(null);
  const [warmedUp, setWarmedUp] = useState<boolean | null>(null);
  const [minutes, setMinutes] = useState(defaultMinutes);
  const [extras, setSelection] = useState<V10Selection>({});
  const selection = { ...extras, minutes };
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const pending = useRef(false);
  const locked = disabled || busy;
  const pain = flags.includes('pain') || !!recoveryAdvice?.pain;
  const resting = pain || decision === 'rest';
  const logCaution = adaptive && recoveryAdvice?.skipExtras;
  function chooseFit(yes: boolean, next = flags) {
    const tired = !yes || adaptive && (next.some(flag => flag !== 'short') || !!recoveryAdvice?.skipExtras);
    setFit(yes);
    setDecision(!tired ? 'scheduled' : !adaptive ? null : recoveryAdvice?.sunday ? 'recovery' : 'lighter');
    setSelection({}); setError('');
  }
  function toggleFlag(key: ReadinessFlag) {
    const next = flags.includes(key) ? flags.filter(item => item !== key) : [...flags, key];
    setFlags(next);
    if (key === 'short') return;
    if (!next.length || next.every(flag => flag === 'short')) { setFit(null); setDecision(null); }
    else chooseFit(false, next);
  }
  const plan = !pain && decision && decision !== 'rest' ? recommendation(decision, fit === true, selection, flags, adaptive) : null;
  const court = plan?.sessionId === 'v10-approach-technique';
  const lowerA = plan?.sessionId === 'v10-lower-a';
  const recovery = plan?.kind === 'recovery';
  const action = resting ? 'Confirm rest day' : warmedUp === false ? recovery ? 'Recovery preparation' : 'Quick warm-up'
    : recovery ? 'Start recovery' : decision === 'lighter' ? 'Start lighter workout' : 'Start workout';
  const fastStart = strength && !adaptive && !adaptiveDefault && !pain && !guidanceLimited &&
    !recoveryAdvice?.caution && !recoveryAdvice?.skipExtras && !recoveryAdvice?.sunday && !flags.length &&
    fit === null && decision === null && warmedUp === null;
  async function continueTraining(shortcut = false) {
    if (pain) { onOpenChange(false); return; }
    if (locked || pending.current) return;
    const choice = shortcut && fastStart ? { fit: true, decision: 'scheduled' as const, warmedUp: true }
      : fit !== null && decision && (resting || warmedUp !== null) ? { fit, decision, warmedUp: warmedUp === true } : null;
    if (!choice) return;
    pending.current = true; setBusy(true); setError('');
    try {
      if (!(await onContinue({ ...choice, selection, flags, adaptive }))) {
        setError('Could not start safely. Your saved workouts stay unchanged. Please try again.');
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Could not start. Please try again.'); }
    finally { pending.current = false; setBusy(false); }
  }
  return <Dialog open onOpenChange={(open: boolean) => { if (!locked) onOpenChange(open); }}>
    <DialogContent className="app-dialog pre-workout-sheet">
      <DialogHeader className=""><StepTrack steps={resting ? 1 : 2} current={Number(fit !== null && decision !== null) + Number(!resting && warmedUp !== null)} /><DialogTitle className="">Ready to Train?</DialogTitle><DialogDescription className="">{name}</DialogDescription></DialogHeader>
      <p className="pre-workout__date">{new Date(`${date}T12:00:00`).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' })}</p>
      {recoveryAdvice && (adaptive || recoveryAdvice.pain || recoveryAdvice.sunday || recoveryAdvice.caution) && <p className="pre-workout__note" role={recoveryAdvice.caution ? 'status' : undefined}>{recoveryAdvice.detail}</p>}
      {fastStart && <button className="btn full" type="button" disabled={locked} onClick={() => void continueTraining(true)}>Fit and warmed up · Start</button>}
      {strength && !adaptiveDefault && <label className="coach-enable"><input type="checkbox" checked={adaptive} disabled={locked}
        onChange={event => { setAdaptive(event.target.checked); setFlags([]); setFit(null); setDecision(null); }} />Adaptive coaching for this workout</label>}
      {strength && adaptive && <fieldset className="pre-workout__question coach-readiness"><legend>Anything affecting training?</legend>
        <div role="group" aria-label="Readiness factors">{readinessOptions.map(([key, text]) =>
          <button type="button" key={key} aria-pressed={flags.includes(key)} disabled={locked} onClick={() => toggleFlag(key)}>{text}</button>)}</div>
      </fieldset>}
      {pain && <p className="pre-workout__note" role="alert">Stop the provoking activity. Seek professional guidance for new, persistent or worsening symptoms. Review any pain reported in today’s check-in before training. A clinician can assess symptoms and advise on treatment.</p>}
      {!pain && !(adaptive && flags.some(flag => flag !== 'short')) && <fieldset className="pre-workout__question"><legend>{recoveryAdvice?.sunday ? 'Recovered and ready for Lower B?' : 'Feeling fit to train?'}</legend>
        <div role="group" aria-label="Feeling fit to train?">
          <button type="button" disabled={locked} aria-label="Yes — fit to train" aria-pressed={fit === true} onClick={() => chooseFit(true)}><span>Yes</span>{fit === true && <Check size={17} aria-hidden="true" />}</button>
          <button type="button" disabled={locked} aria-pressed={fit === false} onClick={() => chooseFit(false)}><span>Not quite</span>{fit === false && <Check size={17} aria-hidden="true" />}</button>
        </div>
      </fieldset>}
      {!resting && <fieldset className="pre-workout__question"><legend>Warmed up?</legend>
        <div role="group" aria-label="Warmed up?">
          <button type="button" disabled={locked} aria-label="Yes — already warmed up" aria-pressed={warmedUp === true} onClick={() => setWarmedUp(true)}><span>Yes</span>{warmedUp === true && <Check size={17} aria-hidden="true" />}</button>
          <button type="button" disabled={locked} aria-pressed={warmedUp === false} onClick={() => setWarmedUp(false)}><span>Not yet</span>{warmedUp === false && <Check size={17} aria-hidden="true" />}</button>
        </div>
      </fieldset>}
      {strength && !resting && <fieldset className="pre-workout__question time-budget"><legend>Time available · minutes</legend>
        <div role="group" aria-label="Time available">{[0, 30, 45, 60].map(value =>
          <button key={value} type="button" disabled={locked} aria-pressed={minutes === value}
            onClick={() => setMinutes(value)}>{value || 'Full'}</button>)}</div>
        {schoolDay && <p className="small-note">Study day · suggested window of 30 minutes</p>}
      </fieldset>}
      {fit === true && !logCaution && originalReference?.differsFromScheduled && <div className="pre-workout__adjustment" role="group" aria-label="Workout dose">
        <button type="button" disabled={locked} aria-pressed={decision === 'scheduled'} onClick={() => setDecision('scheduled')}>Keep previewed workout</button>
        <button type="button" disabled={locked} aria-pressed={decision === 'original'} onClick={() => setDecision('original')}>Use original workout · {originalReference.sets} base sets</button>
      </div>}
      {!pain && (fit === false || fit && logCaution) && <section className="pre-workout__adjustment" aria-label="Choose today's training">
        <p>{adaptive ? 'Adjusted for recovery. Review today’s dose below.' : 'Nothing changes until you choose. If movement hurts, you feel unwell or landings are unstable, choose recovery or rest.'}</p>
        <div role="group" aria-label="Training adjustment">
          {fit && logCaution && <button type="button" disabled={locked} aria-pressed={decision === 'scheduled'}
            onClick={() => setDecision('scheduled')}>Recovered · use scheduled workout</button>}
          {!recoveryAdvice?.sunday && <>{!fit && <button type="button" disabled={locked} aria-pressed={decision === 'original'} onClick={() => setDecision('original')}>Continue original workout{decision === 'original' && <Check size={17} aria-hidden="true" />}</button>}
          <button type="button" disabled={locked} aria-pressed={decision === 'lighter'} onClick={() => setDecision('lighter')}>Use suggested lighter workout{decision === 'lighter' && <Check size={17} aria-hidden="true" />}</button></>}
          <button type="button" disabled={locked} aria-pressed={decision === 'recovery'} onClick={() => setDecision('recovery')}>Switch to recovery session{decision === 'recovery' && <Check size={17} aria-hidden="true" />}</button>
          <button type="button" disabled={locked} aria-pressed={resting} onClick={() => setDecision('rest')}>Rest today{resting && <Check size={17} aria-hidden="true" />}</button>
        </div>
      </section>}
      {fit && decision === 'scheduled' && recoveryAdvice?.skipExtras && (court || lowerA || recoveryAdvice.sunday) &&
        <p className="pre-workout__note" role="status">Recent effort or soreness was logged. Optional power and hold work is off today. Choose lighter training or rest if needed.</p>}
      {!!plan?.choices?.length && <section className="pre-workout__adjustment pre-workout__extras" aria-label="Session options">
        <strong>For this workout</strong>
        <div role="group" aria-label="Session options">{plan.choices.map(({ key, label, selected }) =>
          <button key={key} type="button" disabled={locked} aria-pressed={selected}
            onClick={() => setSelection(current => ({ ...current, [key]: selected ? 0 : 1 }))}>
            <span>{label}</span>{selected && <Check size={17} aria-hidden="true" />}</button>)}</div>
      </section>}
      {!!plan?.options?.length && <section className="pre-workout__adjustment pre-workout__extras" aria-label="Optional work">
        <strong>{court ? 'Court drills' : lowerA ? 'Reactive jumps' : 'Supported holds'} · optional</strong>
        <p>{court ? 'Only on a clear court with room to slow down. Skip extra jumps if practice includes lots of jumping.'
          : lowerA ? 'Skip after heavy jumping or with calf or Achilles discomfort. Start with one set. Try two only after a comfortable next morning.'
          : 'Only if recovered. Use support, breathe steadily and stop before straining. Skip any painful hold.'}</p>
        <div role="group" aria-label="Choose for this session">
          {plan.options.flatMap(item => item.doses.map(sets => <button key={item.key + sets} type="button"
            disabled={locked} aria-pressed={item.selected === sets}
            onClick={() => setSelection(current => ({ ...current, [item.key]: item.selected === sets ? 0 : sets }))}>
            <span>{item.name} · {sets} × {item.target}{item.perSide && ' per side'}</span>
            {item.selected === sets && <Check size={17} aria-hidden="true" />}
          </button>))}
        </div>
        <p role="status">{plan.sets} working sets{(lowerA || court) && ' · ' + plan.contacts + ' planned jump contacts'}</p>
      </section>}
      {resting && <p className="pre-workout__rest" role="status">No session will be logged. Your original workout and history stay unchanged; no catch-up work is added.</p>}
      {plan && (strength || adaptive || fit === false || guidanceLimited || originalReference?.differsFromScheduled) && <div className="pre-workout__recommendation" role="status" aria-label="Starting prescription">
        <strong>{plan.name}</strong><span>{recovery ? 'Comfortable movement · full rest is also valid' : `${plan.exercises} exercises · ${plan.sets} working sets`}</span>
        {adaptive && !plan.options?.length && (lowerA || court) && <span>{plan.contacts} planned jump contacts</span>}
        {plan.kind === 'strength' && plan.minutes && <>
          <span>About {plan.minutes} min including warm-up, rest and transitions · finish around {new Date(Date.now() + plan.minutes * 60000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
          {minutes > 0 && plan.minutes > minutes && <p role="alert">This work exceeds your window. Allow more time or choose rest. Keep full rests.</p>}
          {plan.priorities?.length && <span>First · {plan.priorities.join(' + ')}</span>}
          {!!minutes && plan.cut && <span>Running late? Leave out {plan.cut} first. Keep your rests.</span>}
        </>}
        {plan.detail && <p>{plan.detail}</p>}
        {!!plan.changes?.length && <details className="pre-workout__changes"><summary>Review {plan.changes.length} {plan.changes.length === 1 ? 'change' : 'changes'}</summary>
          <ul>{plan.changes.map((change, index) => <li key={`${change.name}-${index}`}><strong>{change.name}</strong>{adaptive ? <span>{delta(change.before, change.after)}</span>
            : <><span>Original: {change.before}</span><span>For this session: {change.after}</span></>}</li>)}</ul>
        </details>}
      </div>}
      {fit === false && originalReference && <details className="pre-workout__original"><summary>Original workout reference</summary>
        <strong>{originalReference.name}</strong><p>{originalReference.exercises} exercises · {originalReference.sets} working sets</p>
        <p>This stays saved. Any selected adjustment applies only to the session you start. Your medical guidance still applies.</p>
      </details>}
      {guidanceLimited && <div className="pre-workout__guidance"><p>Your saved guidance still limits heavy or impact work. Continuing the original cannot bypass these limits.</p>
        {onReviewGuidance && <button type="button" className="text-button" disabled={locked} onClick={onReviewGuidance}>Review training guidance<ChevronRight size={15} aria-hidden="true" /></button>}
      </div>}
      {!resting && <p className="pre-workout__note">{warmedUp ? 'Use specific lighter ramp-up sets before heavy or explosive work, even when already warm.' : 'Preparation is matched to this workout, including gradual loading or jump preparation when needed.'}</p>}
      {error && <p className="error-text" role="alert">{error}</p>}
      <button type="button" className="btn full pre-workout__start" disabled={locked || (!pain && (fit === null || decision === null || (!resting && warmedUp === null)))} onClick={() => void continueTraining()}>{pain ? 'Close without training' : busy ? resting ? 'Closing…' : 'Preparing…' : action}</button>
    </DialogContent>
  </Dialog>;
}
