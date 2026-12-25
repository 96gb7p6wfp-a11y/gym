import { C, W } from './preparation-steps.ts';
import type { StretchStep } from './stretch-routine.ts';
import type { WarmupPlan } from './session-preparation.ts';

export interface MobilityPreferences {
  disabled: string[];
  instructions: { key: string; text: string }[];
}
export type V10Focus = 'upper' | 'lower' | 'jump' | 'court';
type Movement = Omit<StretchStep, 'key' | 'done'>;

// Keep session records small. Only the prescription and user checks belong
// to the snapshot. Guidance and the optional clock live in the local library.
function movement({ name, target, cue }: Movement, seconds: number, purpose: string, alternative: string) {
  return { name, target, cue, seconds, purpose, alternative };
}
const movements = {
  walk: movement({ ...W.easy, target: '2 min', cue: 'Walk easily with relaxed arm swings or use a stationary bike. Keep breathing comfortable.' },
    120, 'Build warmth without fatigue.', 'March gently in place.'),
  arms: movement(W.arms, 30, 'Prepare your shoulders to reach.', 'Make small, relaxed shoulder rolls.'),
  wall: movement({ ...W.wall, cue: 'Slide your arms up the wall without shrugging. Use a short, comfortable reach.' },
    30, 'Practise shoulder-blade control.', 'Make small shoulder-blade circles with arms relaxed.'),
  thoracic: movement({ ...W.thoracic, cue: 'With arms folded, turn through a small, easy range. Keep hips quiet and breathe freely.' },
    40, 'Move the upper back gently.', 'Sit supported and gently round and release the upper back.'),
  cuff: movement(W.cuff, 40, 'Prepare shoulder rotation.', 'Turn the forearms out with no resistance.'),
  scapular: movement(W.scapular, 30, 'Activate your upper back before pulling or pressing.', 'Draw the shoulder blades together without a band.'),
  ankle: movement(W.ankle, 40, 'Explore a comfortable ankle range.', 'Try small seated ankle circles.'),
  hips: movement(W.hips, 40, 'Practise controlled hip rotation.', 'Hold a support and gently circle one knee.'),
  squat: movement(W.squat, 30, 'Coordinate your hips, knees and ankles.', 'Use a high chair for easy sit-to-stands.'),
  foot: movement(W.foot, 20, 'Feel even contact through the three points of the foot.', 'Practise seated with both feet on the floor.'),
  landing: movement({ ...W.landing, cue: 'Stand tall, settle into a quiet quarter squat and pause. Keep both feet planted. Reset each time.' },
    30, 'Rehearse landing control without impact.', 'Hold a rail and bend your knees slightly.'),
  jump: movement({ ...W.jump, target: '2–3 easy jumps', cue: 'Only when prescribed and comfortable. Build from easy to moderate, resetting fully. Stop for pain or unstable landings.' },
    45, 'Check take-off rhythm and landing quality.', 'Rehearse an arm swing with feet planted.'),
  ramp: movement({ ...W.rehearsal, target: '1–2 easy sets · 4–6 reps', cue: 'At the first lifts, start unloaded or with more assistance. Build gradually before working sets within today’s limits.' },
    60, 'Check control before heavier work.', 'Rehearse only the unloaded path.'),
  pec: movement({ ...C.pec, cue: 'Rest your forearm on a doorway below shoulder height. Step forward slightly and stop at gentle tension.' },
    25, 'Relax the chest after pressing.', 'Release your shoulders back gently with arms low.'),
  shoulder: movement(C.shoulder, 25, 'Ease tension behind the shoulder.', 'Support the elbow and use a shorter reach.'),
  lat: movement(C.lat, 25, 'Relax the sides of the back after pulling.', 'Slide one hand forward on a table while seated.'),
  breathing: movement({ ...C.breathing, target: '1 min · relaxed breaths' },
    60, 'Let breathing settle and release tension.', 'Sit supported and take easy breaths.'),
  hipFlexor: movement({ ...C.hips, cue: 'Half-kneel with padding and a support. Shift forward slightly, keeping your back comfortable.' },
    25, 'Ease the front of the hip.', 'Use a short supported split stance.'),
  hamstring: movement(C.hamstring, 25, 'Relax the back of the thigh.', 'Sit upright and gently straighten one knee.'),
  glute: movement({ ...C.glute, cue: 'Sit supported. Rest one ankle above the opposite knee. Lean forward slightly without pressing down.' },
    25, 'Relax the hip and glute area.', 'Lie down and bring one thigh gently toward the chest.'),
  quad: movement(C.quad, 25, 'Ease the front of the thigh.', 'Bend your knee gently without holding the foot.'),
  calf: movement({ ...C.calf, cue: 'Only if comfortable and symptom-free. Lean gently toward a wall with the back heel planted. Skip for Achilles discomfort. Never bounce or push into a deep stretch.' },
    20, 'Ease the calf after loading.', 'Rest or move the ankle gently while seated if pain-free.'),
  balance: movement({ name: 'Single-Leg Balance', target: '2 × 20 sec / side', cue: 'Hold a stable support. Keep the standing knee soft, ground all three foot points and lift the other foot slightly.' },
    20, 'Build steady single-leg control.', 'Keep your free toes on the floor.'),
  trunk: movement({ ...W.trunk, target: '2 × 4 / side', cue: 'On your back, slowly reach one heel and the opposite arm away. Breathe out. Shorten the reach if your back lifts or feels strained.' },
    45, 'Coordinate limb movement with a stable trunk.', 'Keep arms still and slide one heel along the ground.'),
};
export type MobilityId = keyof typeof movements;

function steps(ids: MobilityId[]): StretchStep[] {
  return ids.map(id => {
    const { name, target, cue } = movements[id];
    return { key: 'v10-prep-' + id, name, target, cue, done: false };
  });
}
export const mobilityLibrary = steps(Object.keys(movements) as MobilityId[]);
export function mobilityInfo(item: StretchStep) {
  const id = item.key.replace(/^v10-prep-/, '') as MobilityId;
  // Never attach shipped media to a user-renamed movement.
  return item.key.startsWith('v10-prep-') && Object.hasOwn(movements, id) && movements[id].name === item.name
    ? { id, ...movements[id] } : undefined;
}
export function enabledMovements(items: StretchStep[], preferences?: MobilityPreferences) {
  return preferences ? items.filter(step => !preferences.disabled.includes(step.key)) : items;
}
export function stabilityRoutine(): StretchStep[] {
  const targets = ['3 × 20 sec / side', '3 × 20 sec / side', '2 × 4 / side', '2 × 6 / side', '2 × 25 sec / side'];
  return steps(['foot', 'balance', 'trunk', 'thoracic', 'hipFlexor']).map((step, index) => ({ ...step, target: targets[index] }));
}
export function v10Warmup(focus: V10Focus): StretchStep[] {
  if (focus === 'upper') return steps(['walk', 'arms', 'wall', 'thoracic', 'cuff', 'scapular', 'ramp']);
  if (focus === 'court') return steps(['walk', 'ankle', 'hips', 'arms', 'wall', 'cuff', 'landing']);
  return steps(['walk', 'ankle', 'hips', 'squat', 'foot', 'landing', ...(focus === 'jump' ? ['jump' as const] : []), 'ramp']);
}
export function v10Cooldown(focus: V10Focus | 'recovery'): StretchStep[] {
  if (focus === 'recovery') return steps(['walk', 'thoracic', 'ankle', 'foot', 'balance', 'hips', 'hipFlexor', 'trunk', 'breathing']);
  if (focus === 'upper') return steps(['pec', 'shoulder', 'lat', 'thoracic', 'breathing']);
  if (focus === 'court') return steps(['shoulder', 'lat', 'hipFlexor', 'glute', 'quad', 'ankle', 'breathing']);
  return steps(['hipFlexor', 'hamstring', 'glute', 'quad', 'ankle', 'calf', 'breathing']);
}

export function v10Preparation(plan: WarmupPlan, phase: 'warmup' | 'cooldown', items?: readonly StretchStep[]) {
  if (plan.kind === 'recovery') return items?.map(item => ({ ...item })) ?? (phase === 'warmup' ? [] : v10Cooldown('recovery'));
  const focus = plan.kind === 'sport' ? 'court' : plan.programSessionId?.includes('lower') ? 'lower' : 'upper';
  const sequence = items ?? (phase === 'warmup' ? v10Warmup(focus) : v10Cooldown(focus));
  const jumps = plan.exercises.some(row => !row.preparationOnly && !row.optionalWork && /jump/i.test(row.name ?? ''));
  const lifting = plan.exercises.some(row => !row.preparationOnly && !row.optionalWork && /squat|press|row|pull|thrust/i.test(row.name ?? ''));
  return sequence.filter(item => {
    if (item.done || item.skipped || phase === 'cooldown') return true;
    const id = mobilityInfo(item)?.id;
    return id === 'jump' ? jumps : id === 'ramp' ? lifting : true;
  }).map(item => ({ ...item }));
}
export function v10PreparationLabel(plan: WarmupPlan) {
  const court = plan.kind === 'sport' || plan.programSessionId === 'v10-approach-technique';
  const recovery = plan.kind === 'recovery';
  const lower = plan.programSessionId?.includes('lower');
  return {
    title: recovery ? 'Recovery' : court ? 'Court preparation' : lower ? 'Lower body' : 'Upper body',
    duration: recovery ? 'Included' : '5–8 min',
    purpose: recovery ? 'Choose easy movement or rest.' : 'Build warmth and coordination without fatigue.',
    rampUp: court ? 'Build court speed with your team. Skip duplicate preparation and extra jumps.'
      : 'Follow today’s limits and take time for easy practice sets before working sets.',
  };
}

/** Explicitly skipping a movement never qualifies it as completed. */
export function markMovement(items: StretchStep[], key: string, done: boolean, skipped = false) {
  return items.map(item => {
    if (item.key !== key) return item;
    const { skipped: _previous, ...fields } = item;
    return { ...fields, done: !skipped && done, ...(skipped ? { skipped: true } : {}) };
  });
}
