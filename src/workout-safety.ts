type Entry = { kg: number | null; reps: number | null };
type Row = Entry & { id: string; done: boolean; coach?: Entry };
type Movement = { logs: Row[]; name: string; mode: string; target: string; quantityUnit?: string };

/** A check, not a ceiling. Only compare with the same movement and unit.
 * Never use an uncommitted draft as its own baseline. */
export function unusualEntry(exercise: Movement, row: Row, previous?: Entry) {
  const prior = exercise.logs.slice(0, exercise.logs.findIndex(set => set.id === row.id)).reverse().find(set => set.done);
  const kg = [row.coach?.kg, previous?.kg, prior?.kg].find(value => value != null && value > 0);
  const checks: string[] = [];
  if (row.kg != null && row.kg > 0) {
    const firstHeavy = /dumbbell|curl|raise|fly\b|flye|kettlebell/i.test(exercise.name) ? 100 : 300;
    if (kg && (row.kg >= kg * 2.5 && row.kg - kg >= 10 || row.kg <= kg / 5 && kg >= 20)) {
      checks.push(row.kg + ' kg vs ' + kg + ' kg expected');
    } else if (row.kg >= firstHeavy && (!kg || row.kg > kg * 1.25)) checks.push(row.kg + ' kg is unusually heavy');
  }
  if (exercise.mode !== 'timed' && !exercise.quantityUnit && row.reps) {
    const target = row.coach?.reps || previous?.reps || prior?.reps ||
      Number(exercise.target.match(/\d+/g)?.slice(0, 2).at(-1));
    if (target && row.reps >= Math.max(15, target * 3)) checks.push(row.reps + ' reps vs ' + target + ' expected');
    else if (row.reps >= 80 && (!target || row.reps >= target * 1.5)) checks.push(row.reps + ' reps');
  }
  return checks.join(' · ');
}

export type Tap = { x: number; y: number; at: number; action: string };
export function retargetedTap(first: Tap | undefined, next: Tap) {
  return !!first && next.action !== first.action && next.at - first.at < 440 &&
    Math.hypot(next.x - first.x, next.y - first.y) < 30;
}

/** Remember the action under a finger, including its set identity. Keep
 * repeats on a stepper valid. Include portalled controls and rest overlays
 * that may be mounted over the old control by the first activation. */
export function protectWorkoutTaps() {
  let last: Tap | undefined;
  let down: Tap | undefined;
  let previousScroll = 0;
  function repeated(event: MouseEvent, next: Tap) {
    // A guide can scroll into the position of a rejected completion. Opening
    // this read-only sheet must not be suppressed after a deliberate scroll.
    // Mutations stay protected even when the app itself scrolled the page.
    if (event.target instanceof Element && event.target.closest('.exercise-guide__trigger')
        && Math.abs(window.scrollY - previousScroll) > 44) return false;
    return retargetedTap(last, next);
  }
  function describe(event: MouseEvent) {
    const node = event.target instanceof Element ? event.target.closest('button,input,summary,label,select,a,[role=button],[role=checkbox]') : null;
    const owner = node?.closest('[data-set-key]')?.getAttribute('data-set-key') ?? '';
    return { x: event.clientX, y: event.clientY, at: event.timeStamp,
      action: owner + '/' + (node?.getAttribute('aria-label') || node?.textContent?.trim() || node?.className || '') };
  }
  function start(event: PointerEvent) {
    down = describe(event);
    if (repeated(event, down)) event.preventDefault();
  }
  function activate(event: MouseEvent) {
    // Assistive, keyboard and label-forwarded clicks have no pointer detail.
    if (!event.detail) return;
    const next = describe(event);
    const changed = down && down.action !== next.action && next.at - down.at < 1000;
    down = undefined;
    if (changed || repeated(event, next)) {
      // A sustained burst on a replaced action is still one gesture.
      if (last && !changed) last = { ...last, at: next.at };
      event.preventDefault();
      event.stopImmediatePropagation();
    } else {
      const inWorkout = event.target instanceof Element && event.target.closest('.repeat-last,.focused-complete-set,.quick-set__complete,.focused-workout [role=checkbox],.focused-workout .set-actions,.rest-floating,.rest-finished');
      previousScroll = window.scrollY;
      last = inWorkout ? next : undefined;
    }
  }
  document.addEventListener('pointerdown', start, true);
  document.addEventListener('click', activate, true);
  return () => {
    document.removeEventListener('pointerdown', start, true);
    document.removeEventListener('click', activate, true);
  };
}
