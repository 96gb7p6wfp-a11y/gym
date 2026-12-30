import { StepTrack } from './components/design';
import { useLayoutEffect, useRef } from 'react';
import { Check, ChevronDown, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui';
import { getQuickWarmup, getQuickWarmupCue, getQuickWarmupPresentation, getWarmupStepInfo, type WarmupPlan } from './session-preparation';
import type { StretchStep } from './stretch-routine';
import { MobilityTools, movementSafety } from './MobilityTools';
import { markMovement, mobilityInfo, type MobilityPreferences } from './v10-mobility';
import './warmup-flow.css';

export { getWarmupPresentation, getQuickWarmupPresentation } from './session-preparation';

interface WarmupFlowProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  plan: WarmupPlan;
  items: StretchStep[];
  override: boolean;
  preferences?: MobilityPreferences;
  disabled?: boolean;
  onChange: (items: StretchStep[]) => void;
  onOverride: () => void;
  onSkip: () => void;
  onStart: () => void;
}

/** Quick preparation is recommended, never a barrier to starting a session. */
export function WarmupFlow({ open, onOpenChange, plan, items, override, preferences, disabled = false, onChange, onOverride, onSkip, onStart }: WarmupFlowProps) {
  const changedControl = useRef<HTMLInputElement | null>(null);
  useLayoutEffect(() => {
    const control = changedControl.current;
    if (disabled || !control) return;
    // Saving briefly disables a controlled checkbox. Restore keyboard focus
    // after that save, without taking focus from another deliberate action.
    if (control.isConnected && document.activeElement === document.body) control.focus({ preventScroll: true });
    changedControl.current = null;
  }, [disabled]);
  const presentation = getQuickWarmupPresentation(plan);
  const quick = getQuickWarmup(plan, items);
  const quickKeys = new Set(quick.map(item => item.key));
  const extra = items.filter(item => !quickKeys.has(item.key));
  const completed = quick.filter(item => item.done).length;
  const ready = quick.length > 0 && completed === quick.length;
  function toggle(item: StretchStep, done: boolean, skipped = false) { onChange(markMovement(items, item.key, done, skipped)); }
  function renderStep(item: StretchStep, index: number, supplemental = false) {
    const information = getWarmupStepInfo(item, plan);
    const guided = !!mobilityInfo(item);
    return <li key={item.key} className={item.done ? 'is-complete' : ''} data-step={index + 1}>
      <label className="warmup-flow__step-heading">
        <span className="warmup-flow__check"><input type="checkbox" checked={item.done} disabled={disabled} aria-label={`Complete ${item.name} in ${supplemental ? 'full preparation' : 'warmup'}`} onChange={event => { if (document.activeElement === event.currentTarget) changedControl.current = event.currentTarget; toggle(item, event.target.checked); }} /><span aria-hidden="true">{item.done && <Check size={17} strokeWidth={2.5} />}</span></span>
        <span className="warmup-flow__step-copy"><span className="warmup-flow__step-name" role="heading" aria-level={3}>{item.name}</span><span className="warmup-flow__target">{item.target}{item.skipped && ' · Skipped'}{item.done && <span className="warmup-flow__done">Done</span>}</span></span>
      </label>
      <p className="warmup-flow__technique">{guided ? item.cue : getQuickWarmupCue(item)}</p>
      {guided ? <MobilityTools onComplete={() => toggle(item, true)} item={item} preferences={preferences} onSkip={skip => toggle(item, false, skip)} disabled={disabled} />
        : <details className="warmup-flow__details"><summary aria-label={`Instructions for ${item.name}`}>Details<ChevronDown size={15} aria-hidden="true" /></summary>
        <p>{item.cue}</p>{information.followUp && <p>{information.followUp}</p>}
        {information.alternatives.length > 0 && <div className="warmup-flow__alternatives"><p>Need an alternative?</p>{information.alternatives.map(choice => <button key={choice.name} type="button" disabled={disabled} onClick={() => onChange(items.map(step => step.key === item.key ? { ...step, ...choice, done: false } : step))}><RefreshCw size={16} aria-hidden="true" /><span><strong>{choice.name}</strong><small>{choice.target}</small></span></button>)}</div>}
      </details>}
    </li>;
  }
  return <Dialog open={open} onOpenChange={(next: boolean) => { if (!disabled) onOpenChange(next); }}>
    <DialogContent className="app-dialog warmup-flow-sheet">
      <DialogHeader className="warmup-flow__header">{quick.length > 0 && <StepTrack steps={quick.length} current={override ? quick.length : completed} />}<DialogTitle className="">Warm-up</DialogTitle><DialogDescription className="">{presentation.title.replace('Preparation', 'quick prep')} · {presentation.duration}</DialogDescription></DialogHeader>
      <p className="warmup-flow__intro">{plan.programRevision === '10' ? 'Build warmth gradually. ' + movementSafety : plan.kind === 'recovery' ? 'Ease into movement at your own pace.' : plan.programRevision === '13.1' && quick.length === 0 ? 'Preparation is already part of this easy session. Complete rest is also an option.' : plan.programRevision && quick.some(item => /bike|dynamic mobility/i.test(item.name) && /min/.test(item.target)) ? 'One easy preparation sequence. Finish ready, not tired.' : '30–60 sec easy movement, then these drills.'}</p>
      {quick.length > 0 && <ol className="warmup-flow__steps" aria-label="Quick warm-up exercises">{quick.map((item, index) => renderStep(item, index))}</ol>}
      <p className="warmup-flow__ramp">{presentation.rampUp}</p>
      <div className="warmup-flow__progress" role="status" aria-label="Warm-up progress">{override ? 'Warmed up elsewhere' : quick.length === 0 ? 'No preparation checklist needed' : ready ? 'Quick prep complete' : `${completed} of ${quick.length} completed`}</div>
      {plan.programRevision === '10' && !override && <button type="button" className="text-button warmup-flow__elsewhere" disabled={disabled} onClick={onOverride}>I warmed up elsewhere</button>}
      {plan.programRevision !== '10' && items.length > 0 && <details className="warmup-flow__full"><summary>Full preparation<small>{extra.length ? `${extra.length} more drills` : 'Saved routine'}</small><ChevronDown size={16} aria-hidden="true" /></summary><p>{extra.length ? 'Your saved routine, alongside the quick prep above. Use more preparation when needed.' : 'Your saved routine is shown above. Open a drill’s details for its full instructions.'}</p>{extra.length > 0 && <ol className="warmup-flow__steps" aria-label="Additional preparation exercises">{extra.map((item, index) => renderStep(item, index, true))}</ol>}{!override && <button type="button" className="text-button warmup-flow__elsewhere" disabled={disabled} onClick={onOverride}>I warmed up elsewhere</button>}</details>}
      <div className="warmup-flow__actions">{!override && quick.length > 0 && <small>{completed} done · {quick.filter(item => item.skipped).length} skipped{!ready && ' · Start leaves unfinished drills unlogged'}</small>}<button type="button" className="btn full" disabled={disabled} onClick={onStart}>Start workout</button>{quick.length > 0 && !ready && !override && <button type="button" className="text-button warmup-flow__skip" disabled={disabled} onClick={onSkip}>Skip warm-up</button>}</div>
    </DialogContent>
  </Dialog>;
}
