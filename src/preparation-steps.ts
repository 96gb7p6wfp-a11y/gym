import type { StretchStep } from './stretch-routine.ts';

export type Template = Omit<StretchStep, 'done'> & { concept: string };
const step = (phase: string, concept: string, name: string, target: string, cue: string): Template =>
  ({ key: `prep-${phase}-${concept}`, concept, name, target, cue });
export const W = {
  easy: step('warmup', 'easy', 'Easy Walk + Arm Swing', '2–3 min', 'Start easily and build warmth. Let the arms swing naturally.'),
  arms: step('warmup', 'arms', 'Arm Circles', '6–8 each direction', 'Start small and gradually open the circle. Keep it comfortable; no long holds.'),
  wall: step('warmup', 'wall', 'Wall Slide', '6–8 reps', 'Slide the arms smoothly; keep the ribs down and avoid shrugging.'),
  thoracic: step('warmup', 'thoracic', 'Thoracic Rotation', '6 / side', 'Turn gently through the upper back, without forcing the shoulder.'),
  ankle: step('warmup', 'ankle', 'Ankle Knee-to-Wall', '6–8 / side', 'Keep the heel down and move the knee forward smoothly within a comfortable range.'),
  hips: step('warmup', 'hips', '90/90 Hip Switch', '6 / side', 'Move slowly between sides. Do not force the knees into the floor.'),
  squat: step('warmup', 'squat', 'Bodyweight Squat', '6–8 reps', 'Rehearse a comfortable squat with feet planted and knees tracking over the toes.'),
  hinge: step('warmup', 'hinge', 'Unloaded Hip Hinge', '6–8 reps', 'Use soft knees and send the hips back. Stop before the back rounds.'),
  foot: step('warmup', 'foot', 'Short-Foot', '15–20 sec / side', 'Keep the heel and both toe bases down. Gently shorten the arch without curling the toes.'),
  jump: step('warmup', 'jump', 'Jump Ramp-Up', '3 gradual jumps', 'Build from easy to moderate to fast, with full resets. Skip if jumping is painful.'),
  rehearsal: step('warmup', 'rehearsal', 'Light Rehearsal Sets', '4–6 easy reps', 'Rehearse your first strength pattern with no load or a very light load. Add gradual loading at the lift, before working sets.'),
  cuff: step('warmup', 'cuff', 'Light External Rotation', '8 / side', 'Use a very light band or cable. Keep the elbow by your side and rotate smoothly, without shrugging.'),
  scapular: step('warmup', 'scapular', 'Scapular Row', '8 easy reps', 'Use a light band or cable. Draw the shoulder blades back gently; keep the neck relaxed.'),
  glute: step('warmup', 'glute', 'Glute Bridge', '8 easy reps', 'Lift through the hips with ribs controlled. Stop before the lower back arches.'),
  trunk: step('warmup', 'trunk', 'Dead Bug', '4 / side', 'Exhale gently, keep the ribs down and move only as far as the back stays comfortable.'),
  landing: step('warmup', 'landing', 'Snap-Down Landing', '3 easy reps', 'Rise onto the toes, then settle into a quiet quarter squat without jumping. Knees track with the feet.'),
  upperPower: step('warmup', 'upper-power', 'Progressive Throw Rehearsal', '3 single reps', 'Use a light ball with a clear throwing area. Build from easy to moderate to fast; reset fully, never throw to fatigue.'),
  breathing: step('warmup', 'breathing', '90/90 Breathing', '4 easy breaths', 'Let the ribs settle with a gentle exhale. Avoid arching or forcing the breath.'),
};
export const C = {
  walk: step('cooldown', 'walk', 'Easy Walk + Breathing', '1–3 min', 'Let your breathing settle at an easy pace. No extra conditioning.'),
  shoulder: step('cooldown', 'shoulder', 'Cross-Body Shoulder Stretch', '20–30 sec / side', 'Bring one arm gently across the chest. Keep the shoulder down; stop if it pinches.'),
  pec: step('cooldown', 'pec', 'Pec Stretch', '20–30 sec / side', 'Use a doorway with the elbow below shoulder height. Turn gently; never force the shoulder.'),
  lat: step('cooldown', 'lat', 'Lat Stretch', '20–30 sec / side', 'Rest the hands on a support and ease the hips back. Keep the reach comfortable and pain-free.'),
  biceps: step('cooldown', 'biceps', 'Biceps Stretch', '15–20 sec / side', 'With the arm low and straight, gently reach behind the body. Use a small range; do not pull the shoulder forward.'),
  triceps: step('cooldown', 'triceps', 'Triceps Stretch', '20–30 sec / side', 'Bend the elbow overhead only if comfortable. Keep ribs down and use no force on the elbow.'),
  quad: step('cooldown', 'quad', 'Standing Quad Stretch', '20–30 sec / side', 'Use a support for balance. Keep the knees close and gently tuck the pelvis; do not pull hard.'),
  hamstring: step('cooldown', 'hamstring', 'Hamstring Stretch', '20–30 sec / side', 'Rest the heel on a low support and hinge gently. Keep the back comfortable; do not force the range.'),
  glute: step('cooldown', 'glute', 'Glute Stretch', '20–30 sec / side', 'Use a comfortable figure-four position. Ease in gently without pressing on the knee.'),
  calf: step('cooldown', 'calf', 'Gastrocnemius Stretch', '20–30 sec / side', 'Keep the back heel down and knee straight. Hold gentle tension without bouncing.'),
  hips: step('cooldown', 'hips', 'Hip Flexor Stretch', '20–30 sec / side', 'Gently tuck the pelvis and keep the ribs down. Do not arch the lower back.'),
  adductors: step('cooldown', 'adductors', 'Adductor Stretch', '20–30 sec / side', 'Use a shallow side lunge with support. Stop at a gentle inner-thigh stretch, without knee pain.'),
  breathing: step('cooldown', 'breathing', '90/90 Breathing', '4 easy breaths', 'Rest with feet supported and let the ribs settle. Breathe gently without forcing a stretch.'),
};
