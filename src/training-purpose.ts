/** Presentation guidance describes the scheduled intent, never a recovery score. */
export type SessionPurpose = {
  title: string;
  subtitle: string;
  focus: string;
  intensity: string;
  fatigue: string;
};

type PurposePlan = { name?: string; kind?: string; goal?: string; programRevision?: '8.1' | '13.1' | '9' | '10'; programSessionId?: string; subtitle?: string; exercises?: { name?: string; group?: string }[] };
type IntentExercise = { name?: string; group?: string; category?: string; goal?: string; mode?: string };

export function getSessionPurpose(plan: PurposePlan, _dayIndex?: number): SessionPurpose {
  const name = plan.name ?? 'Workout';
  const normalized = name.toLowerCase();
  const goal = plan.goal;
  if (plan.programRevision === '10' && plan.kind === 'strength') {
    const [title, subtitle] = name.replace(/^(?:Short · )?(?:Modified|Lighter) — /, '').split(' — ');
    const intent = plan.programSessionId === 'v10-approach-technique' ? 'Court technique'
      : plan.programSessionId === 'v10-lower-a' ? (plan.exercises?.some(row => /jump/i.test(row.name ?? ''))
        ? 'Jump first while fresh. Stop if height drops.' : 'Controlled leg work · no jumps')
      : plan.programSessionId === 'v10-upper-a' ? 'Controlled pressing and pulling'
      : 'Build muscle while keeping the shoulders fresh';
    return { title, subtitle: subtitle ?? intent, focus: subtitle ?? intent,
      intensity: goal === 'mobility' ? 'Optional' : 'Quality first', fatigue: 'Stop if pain develops or control declines.' };
  }
  if (plan.programRevision === '9') {
    const purpose: Record<string, [string, string]> = {
      'v9-upper-a': ['Spike power + upper-body strength', 'Fast throws · demanding, controlled strength'],
      'v9-speed-lower-a': ['Acceleration + maximal jump + heavy strength', 'Four stages · fresh power before challenging lifting'],
      'v9-agility-upper-b': ['Defensive quickness + upper-body development', 'Clear-space agility · controlled upper-body work'],
      'v9-lower-b': ['Speed + Lower-Body Strength', 'Complete Lower B · check Friday fatigue first'],
      'v9-match-primer': ['Pre-match preparation · optional', 'No heavy lifting or maximal jumps · full rest is valid'],
      'v9-approach-technique': ['Approach rhythm + coordination', 'Optional footwork · no maximal indoor jumps'],
    };
    const entry = purpose[plan.programSessionId ?? ''];
    if (entry) return { title: name, subtitle: plan.subtitle ?? entry[0], focus: entry[1], intensity: plan.programSessionId === 'v9-match-primer' ? 'Easy preparation' : 'Exercise-specific effort', fatigue: 'Follow your recorded guidance and readiness; stop relevant work for pain or declining control.' };
  }
  if (plan.programRevision === '13.1') {
    if (/approach power.*upper a/i.test(name)) return { title: name, subtitle: 'Approach Power + Upper-body Strength', focus: 'Quality takeoffs · strong pulling and pressing', intensity: 'Power + muscle', fatigue: 'Adjust jumping around matches and readiness' };
    if (/lower strength.*reactive power/i.test(name)) return { title: name, subtitle: 'Maximum Force + Quality CMJs', focus: 'Fresh CMJs, then strength · no complex circuit', intensity: 'Controlled strength', fatigue: 'Full recovery · no extra plyometrics' };
    if (/^upper b\s*[—–-]/i.test(name)) return { title: 'Upper B', subtitle: 'Athletic Physique + Spike Power', focus: 'Chest, back, shoulders and arms · controlled reps', intensity: 'Power + hypertrophy', fatigue: 'Protect shoulder quality before Friday' };
    if (/lower strength b/i.test(name)) return { title: name, subtitle: 'Strength + Single-leg Control', focus: 'Hip strength · stable unilateral work', intensity: 'Controlled strength', fatigue: 'Reduce, rest or explicitly move if Friday fatigue remains' };
    if (/primer|pre-match/i.test(name)) return { title: name, subtitle: 'Pre-match preparation · Optional', focus: 'Footwork · mobility · shoulder activation', intensity: 'Easy preparation', fatigue: 'Full rest is valid · no maximal jumps' };
  }
  if (plan.programRevision === '8.1') {
    if (/^upper a$/i.test(name)) return { title: name, subtitle: 'Spike Power + Strength + Physique', focus: 'Fast slams · clean pulling and pressing', intensity: 'Power + strength', fatigue: 'After a demanding match, omit slams and reduce hard pressing' };
    if (/^upper b$/i.test(name)) return { title: name, subtitle: 'Rotational Power + Shoulder + Physique', focus: 'Rotational power · controlled shoulder work', intensity: 'Power + physique', fatigue: 'Keep enough energy for Friday volleyball' };
    if (/main jump.*heavy lower a/i.test(name)) {
      const retest = plan.exercises?.some(exercise => /retest/i.test(exercise.group ?? ''));
      return { title: name, subtitle: retest ? 'Fresh Jump Tests + Reduced Strength' : 'Vertical Jump + Maximum Force Production', focus: retest ? 'Standing and approach tests before strength' : 'Maximum takeoff · quality before quantity', intensity: 'Maximum intent · full recovery', fatigue: retest ? 'No additional full-volume jump session' : 'Hack Squat → 4 min → CMJ → 2–3 min → repeat' };
    }
    if (/heavy lower b/i.test(name)) return { title: name, subtitle: 'Strength + Single-leg Stability', focus: 'Strong reps · stable single-leg work', intensity: 'Controlled strength', fatigue: 'Reduce work if Friday’s load is still affecting readiness' };
    if (/pre-match primer/i.test(name)) return { title: name, subtitle: 'Easy readiness for tomorrow', focus: 'Three progressive approaches · finish fresh', intensity: 'Low fatigue', fatigue: 'Full rest is a valid choice when tired or travelling' };
  }
  if (name === 'Match') return { title: 'Match', subtitle: 'Your highest priority today', focus: 'Compete fresh · fuel well', intensity: 'Match effort', fatigue: 'No extra plyometrics or evening legs' };
  if (goal && /main jump.*heavy lower/i.test(name)) return { title: name, subtitle: 'Approach height + maximal force', focus: 'Eight maximal approaches · six CMJs in the build weeks', intensity: 'Quality first · full recovery', fatigue: '2–3 min after each complex movement' };
  if (goal && /reactive.*hard lower/i.test(name)) return { title: name, subtitle: 'Reactive takeoff + supporting strength', focus: 'Fast contacts · controlled lifting', intensity: 'Readiness first', fatigue: 'Protect jump quality after Friday' };
  if (goal && /pre-match primer/i.test(name)) return { title: name, subtitle: 'Fast + springy for tomorrow', focus: 'Only three approach jumps · easy structural work', intensity: 'Low fatigue', fatigue: 'Do not add work when you feel good' };
  if (goal && /^upper power [ab]$/i.test(name)) return { title: name, subtitle: /A$/.test(name) ? 'Hitting power + back, shoulders and abs' : 'Upper power + athletic muscle', focus: 'Fast throws · controlled pulling and pressing', intensity: 'Power + strength', fatigue: 'Keep enough energy for volleyball' };
  if (plan.kind === 'sport' || goal === 'sport' || /volleyball/.test(normalized)) return {
    title: name, subtitle: 'Sport skills + match performance', focus: 'Quality movement · fuel well', intensity: 'Sport session', fatigue: 'Manage extra leg work',
  };
  if (plan.kind === 'recovery' || goal === 'recovery' || /recovery/.test(normalized)) return {
    title: name, subtitle: 'Restore movement + prepare for tomorrow', focus: 'Easy pace · comfortable range', intensity: 'Easy', fatigue: 'Keep it light',
  };
  if (/primer/.test(normalized) && (!goal || goal === 'jump' || goal === 'power')) return {
    title: 'Jump primer', subtitle: 'Jump rhythm + takeoff technique', focus: 'Fresh legs · full recovery', intensity: 'Low volume', fatigue: 'Stop before fatigue',
  };
  if ((/main jump|complex lower|explosive lower/.test(normalized) && (!goal || goal === 'jump' || goal === 'power')) || goal === 'jump') return {
    title: /main jump|complex lower/.test(normalized) ? 'Explosive Lower' : name,
    subtitle: 'Jump height + lower-body power', focus: 'Fast intent · high-quality reps', intensity: 'Quality first', fatigue: 'Full recovery between efforts',
  };
  if (/lower strength/.test(normalized) && (!goal || goal === 'strength')) return {
    title: 'Lower Strength', subtitle: 'Force production + stronger takeoff', focus: 'Strong reps · controlled landings', intensity: 'Strength focus', fatigue: 'Keep 1–2 reps in reserve',
  };
  if (/upper power/.test(normalized) && (!goal || goal === 'power')) return {
    title: 'Upper Power', subtitle: 'Hitting power + upper-body strength', focus: 'Fast throws · controlled lifting', intensity: 'Power + strength', fatigue: 'Keep explosive reps crisp',
  };
  if (/upper strength/.test(normalized) && (!goal || goal === 'strength')) return {
    title: 'Upper Strength', subtitle: 'Strength + upper-body development', focus: 'Full range · strong reps', intensity: 'Strength focus', fatigue: 'Leave 1–2 reps in reserve',
  };
  if (goal === 'power') return {
    title: name, subtitle: 'Fast force production', focus: 'Explosive intent · full recovery', intensity: 'Quality first', fatigue: 'Stop when speed drops',
  };
  if (goal === 'hypertrophy') return {
    title: name, subtitle: 'Muscle development', focus: 'Controlled reps · full range', intensity: 'Controlled effort', fatigue: 'Keep 1–3 reps in reserve',
  };
  if (goal === 'mobility') return {
    title: name, subtitle: 'Movement range + control', focus: 'Comfortable range · smooth movement', intensity: 'Easy', fatigue: 'No forced positions',
  };
  if (goal === 'capacity') return {
    title: name, subtitle: 'Work capacity + movement quality', focus: 'Steady effort · clean technique', intensity: 'Steady', fatigue: 'Keep enough energy for volleyball',
  };
  return {
    title: name, subtitle: goal === 'strength' ? 'Strength + force production' : 'Your planned training',
    focus: 'Consistent technique · quality reps', intensity: 'Follow your targets', fatigue: 'Adjust to how you feel',
  };
}

export function getExerciseIntent(exercise: IntentExercise): string {
  const description = `${exercise.name ?? ''} ${exercise.group ?? ''} ${exercise.category ?? ''}`.toLowerCase();
  if (/pogo/.test(description)) return 'Quick contacts · quiet, springy landings';
  if (/jump|throw|slam|sprint|plyometric|power/.test(description) || exercise.goal === 'power' || exercise.goal === 'jump') return 'Explosive intent · reset before each rep';
  if (/mobility|stretch|recovery|walk/.test(description) || exercise.goal === 'mobility' || exercise.goal === 'recovery') return 'Easy pace · comfortable range';
  if (/plank|hold|isometric/.test(description)) return 'Steady breathing · hold a strong position';
  if (/curl|raise|fly|pec deck|pushdown|hypertrophy/.test(description) || exercise.goal === 'hypertrophy') return 'Controlled reps · full comfortable range';
  return 'Controlled lowering · strong lift';
}
