import { firstSetTrend } from './strength-context.ts';
import { areComparableExercises, exercisePerformanceIdentity, normalizeEquipmentLabel, type PerformanceExerciseReference } from './exercise-identity.ts';
export { areComparableExercises, exercisePerformanceIdentity, normalizeEquipmentLabel, type PerformanceExerciseReference } from './exercise-identity.ts';
import { NutritionPayloadSchema } from './domain.js';
import { isGymTraining } from './training-classification.ts';
import type { ActivityRecord } from './activities.ts';
import type { JumpEntry, PerformanceData } from './performance-data.ts';
import { findLibraryExercise } from './exercise-library.ts';
import { exerciseLoadIncrement, validLoadIncrement } from './workout-input-steps.ts';
import { reportWeekStart, shiftReportDate, type ReportNutritionRecord, type ReportPlanDay, type ReportSession } from './weekly-report.ts';

type LoggedExercise = ReportSession['exercises'][number];
type LoggedSet = LoggedExercise['logs'][number];
export type ProgressionExercise = Pick<LoggedExercise, 'key' | 'name' | 'group' | 'target' | 'mode'> & Partial<Pick<LoggedExercise, 'loadBasis' | 'seriesRole' | 'measurement' | 'quantityUnit' | 'targetRpe' | 'perSide'>> & { exerciseId?: string; equipmentLabel?: string; preparationOnly?: boolean; sets?: number; targetRir?: number; prescribedDistanceM?: number; loadIncrementKg?: number };
export interface ProgressionRecommendation {
  kind: 'load' | 'reps' | 'hold' | 'reduce' | 'quality' | 'baseline';
  trend?: string;
  stepTooLarge?: boolean;
  sportHold?: boolean;
  title: string;
  cue: string;
  reason: string;
  intent: string;
  kg?: number;
  reps?: number;
  previous?: { kg: number | null; reps: number };
  history?: { date: string; kg: number | null; reps: number[]; rir: number[] | null };
}
export interface ProgressionContext { volleyballWithin24Hours?: boolean; loadIncrementKg?: number; lowFatigueSession?: boolean; readinessLevel?: 'great' | 'normal' | 'tired' | 'poor'; readiness?: { energy: 'low' | 'normal' | 'high'; soreness: 'low' | 'moderate' | 'high' } }
export interface WeightPoint { date: string; kg: number }
export interface WeightWeek { date: string; kg: number; days: number; adequate: boolean }
export interface WeightSummary {
  points: WeightPoint[];
  weeks: WeightWeek[];
  current: number | null;
  weeklyAverage: number | null;
  weeklyDays: number;
  change30Days: number | null;
  stableThreeWeeks: boolean;
  stableTwoWeeks: boolean;
  insight: string | null;
}
export interface JumpSummary {
  type: JumpEntry['type'];
  measurement: JumpEntry['measurement'];
  points: { date: string; cm: number; id?: string }[];
  current: number;
  best: number;
  change30Days: number | null;
}
export interface PersonalRecord {
  key: string; exerciseKey: string; name: string;
  kind: 'weight' | 'reps' | 'estimated-1rm' | 'volume' | 'height' | 'touch' | 'distance';
  value: number; unit: 'kg' | 'reps' | 'cm'; date: string;
  context: string; isNew: boolean; sessionId?: string;
}
export interface PerformanceSummary {
  weight: WeightSummary;
  jumps: JumpSummary[];
  records: PersonalRecord[];
  strengthChanges: StrengthChange[];
  gymSessions: number; gymDays: number; volleyballSessions: number; consistencyPercent: number | null;
  weeklyVolumeKg: number; weeklySets: number;
  load: { level: 'unknown' | 'limited' | 'steady' | 'higher'; label: string; cue: string };
  insights: string[];
}

export interface StrengthChange {
  id: string;
  name: string;
  previous: number;
  current: number;
  reps: number;
  percent: number;
  previousDate: string;
  currentDate: string;
  sessionCount: number;
  equipmentLabel?: string;
  effort: 'matched' | 'unrecorded';
  rir: number | null;
}

const round = (n: number, places = 1) => Math.round(n * 10 ** places) / 10 ** places;
const number = (n: number) => n.toLocaleString('en-GB', { maximumFractionDigits: 1 });
const positive = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
const validDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(new Date(`${value}T12:00:00Z`).getTime()) && new Date(`${value}T12:00:00Z`).toISOString().slice(0, 10) === value;
const identity = exercisePerformanceIdentity;
const savedSessions = (sessions: readonly ReportSession[], today: string) => sessions.filter(s => s.status === 'completed' && s.deletedAt == null && s.date <= today).sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
const strengthSets = (exercise: LoggedExercise) => exercise.logs.filter(log => log.done && positive(log.kg) && positive(log.reps));
const measuredSets = (exercise: LoggedExercise) => exercise.logs.filter(log => log.done && positive(log.measurementCm) && (exercise.mode === 'timed' ? positive(log.seconds) : positive(log.reps)));
const lowerBody = (exercise: ProgressionExercise) => /squat|lunge|deadlift|hip thrust|leg press|hamstring|calf|calves|lower|quad|glute|jump|nordic|leg curl|leg extension|step.?up|hip.?flex|adduct|tibialis|copenhagen|good.?morning|romanian|\brdl\b/i.test(`${exercise.name} ${exercise.group} ${findLibraryExercise(exercise)?.muscles.join(' ') ?? ''}`);
const powerExercise = (exercise: ProgressionExercise) => ['Power', 'Plyometric', 'Speed'].includes(findLibraryExercise(exercise)?.category ?? '') || /jump|plyo|bound|pogo|hop|throw|slam|explosive|sprint|power clean|hang clean|snatch/i.test(`${exercise.name} ${exercise.group}`);
const validRir = (rir: number | null | undefined): rir is number => typeof rir === 'number' && Number.isFinite(rir) && rir >= 0 && rir <= 10;
/** Unknown effort is reported as unknown; known different efforts are not a like-for-like gain. */
export function areComparableSetEfforts(a: Pick<LoggedSet, 'rir'>, b: Pick<LoggedSet, 'rir'>): boolean {
  return !validRir(a.rir) || !validRir(b.rir) || a.rir === b.rir;
}
/** Estimates are for conventional loaded strength sets, never jumps, throws, time, carries or assistance. */
export function isOneRepMaxExercise(exercise: ProgressionExercise): boolean {
  return exercise.mode === 'weight' && !exercise.preparationOnly && !exercise.measurement && !exercise.quantityUnit
    && !powerExercise(exercise) && !/assisted.*pull.?up|pull.?up.*assisted/i.test(exercise.name);
}
export function exerciseIntent(exercise: ProgressionExercise): string {
  if (powerExercise(exercise)) return 'Fast intent · stop when speed or landing quality drops';
  if (exercise.mode === 'timed') return 'Steady position · comfortable breathing';
  const range = repRange(exercise.target);
  return range && range[1] <= 6 ? 'Controlled lowering · strong lift' : 'Controlled reps · full comfortable range';
}
export function repRange(target: string): [number, number] | null {
  if (/sec|min|\bhold\b/i.test(target)) return null;
  const match = target.match(/(\d+)\s*(?:[–—-]\s*(\d+))?/);
  if (!match) return null;
  const low = Number(match[1]), high = Number(match[2] ?? match[1]);
  return low > 0 && high >= low && high <= 50 ? [low, high] : null;
}
function previousPerformance(exercise: ProgressionExercise, sessions: readonly ReportSession[], date: string) {
  return savedSessions(sessions, date).flatMap(session => {
    const candidates = session.exercises.filter(item => !item.preparationOnly && identity(item) === identity(exercise));
    const exact = candidates.filter(item => item.key === exercise.key);
    const matching = exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : undefined;
    // Two matching entries in one workout are not two comparable sessions.
    return matching ? [{ exercise: matching, date: session.date, sessionId: session.id, reduced: session.coaching?.dose === 'lighter' }] : [];
  });
}

/** Suggestions are advisory. No saved load, set, rep or nutrition target is changed. */
export function getProgressionRecommendation(exercise: ProgressionExercise, sessions: readonly ReportSession[], date: string, context: ProgressionContext = {}): ProgressionRecommendation {
  const history = previousPerformance(exercise, sessions, date);
  const latest = history.at(-1)?.exercise;
  const previous = history.at(-2)?.exercise;
  const intent = exerciseIntent(exercise);
  if (latest?.stoppedForPain) return { intent, kind: 'quality', title: 'Review before loading',
    cue: 'Stop provoking movements and seek guidance for ongoing symptoms.', reason: 'Previously stopped for pain.' };
  const recorded = latest?.logs.filter(log => log.done && positive(log.reps) && (exercise.mode === 'bodyweight' || positive(log.kg))) ?? [];
  const historyLoad = recorded[0]?.kg;
  const historySummary = recorded.length && recorded.every(log => log.kg === historyLoad) ? {
    date: history.at(-1)!.date, kg: historyLoad ?? null, reps: recorded.map(log => log.reps!),
    rir: recorded.every(log => validRir(log.rir)) ? recorded.map(log => log.rir!) : null,
  } : undefined;
  const trend = firstSetTrend(history,date);
  const base = { intent, ...(trend ? {trend} : {}), ...(historySummary ? { history: historySummary } : {}) };
  if (exercise.prescribedDistanceM != null) return { ...base, kind: 'quality', title: 'Acceleration quality',
    cue: 'Use a clear lane with deceleration space. Reset fully, keep short efforts fast and stop if control or speed deteriorates.',
    reason: 'Planned distance is not a measured sprint result. Record a time only when actually measured; compare the same distance, timing method and protocol.' };
  if (exercise.preparationOnly) return { ...base, kind: 'quality', title: 'Easy preparation only', cue: 'Follow your individual clearance guidance. Use comfortable unloaded or light rehearsal; do not chase load or jump height.', reason: 'This preparation alternative is not a heavy-lifting or maximal-impact recommendation.' };
  if (context.readinessLevel === 'poor') return { ...base, kind: 'quality', title: 'Recovery first today',
    cue: 'Use the recovery recommendation and stop painful or unstable movement. Do not chase load, maximal jumps or catch-up work.',
    reason: 'You reported Poor readiness for this date. This is self-reported context, not medical clearance.' };
  if (context.readinessLevel === 'tired') return { ...base, kind: powerExercise(exercise) ? 'quality' : 'hold', title: 'Keep the adjusted dose',
    cue: powerExercise(exercise) ? 'Use the recommended reduced contacts and keep each effort controlled. Stop when output or landing control drops.' : 'Keep the recommended controlled load and reduced working dose. No overload suggestion today.',
    reason: 'You reported Tired readiness for this date; a previous good workout does not override that choice.' };
  if (context.lowFatigueSession || (exercise.targetRpe != null && exercise.targetRpe <= 6)) return { ...base, kind: 'quality', title: 'Keep this easy', cue: 'Follow the planned effort. Keep plenty in reserve; do not add load or sets today.', reason: 'Primer or reduced-readiness work prioritizes freshness over overload.' };
  if (exercise.quantityUnit) return { ...base, kind: 'quality', title: 'Distance + posture', cue: 'Use the planned metres per side. Stay tall; do not chase reps or extra load.', reason: 'Carry distance is not a repetition or a 1RM test.' };
  if (/assisted.*pull.?up|pull.?up.*assisted/i.test(exercise.name)) {
    const upper = repRange(exercise.target)?.[1] ?? 8;
    return { ...base, kind: 'quality', title: 'Clean pulling first', cue: `Build every planned set to ${upper} clean reps with the prescribed reps in reserve, then consider less assistance. Kg records added load only.`, reason: 'More assistance is not more strength; keep the assistance setup in workout notes.' };
  }
  if (!context.readinessLevel && (context.readiness?.energy === 'low' || (context.readiness?.soreness === 'high' && lowerBody(exercise)))) return { ...base, kind: powerExercise(exercise) ? 'quality' : 'hold', title: 'Keep it easy today', cue: powerExercise(exercise) ? 'Use fewer crisp contacts. Stop if jump height or landing control falls.' : 'Keep a comfortable load. Reduce a set if your warm-up feels heavy.', reason: 'Your energy or leg soreness check-in suggests moderating this movement.' };
  if (powerExercise(exercise) || exercise.measurement) return {
    ...base, kind: 'quality', title: 'Quality first', cue: 'Keep reps fast. Finish before jump height or landing control drops.',
    reason: 'Explosive work progresses through crisp, repeatable output, not automatic load increases.',
  };
  if (/trap.?bar.*deadlift/i.test(exercise.name) && history.length < 2) return {
    ...base, kind: 'quality', title: 'Technique first',
    cue: 'Follow your planned load and warm-up. If the lift is unfamiliar, rehearse the hinge and check the actual empty bar weight with a coach before loading it.',
    reason: 'Fewer than two comparable sessions are recorded. Missing logs do not establish your experience or justify changing your exercise selection.',
  };
  if (exercise.mode === 'timed') return { ...base, kind: 'quality', title: 'Own the full interval', cue: 'Keep the planned time with a steady position.', reason: 'Add time only when every interval stays controlled.' };
  const range = repRange(exercise.target);
  const completed = latest?.logs.filter(log => log.done && positive(log.reps) && (exercise.mode === 'bodyweight' || positive(log.kg))) ?? [];
  if (!completed.length || !range) return { ...base, kind: 'baseline', title: 'Build your baseline', cue: 'Use a controlled load and leave about 2 reps in reserve.', reason: 'A completed comparable session is needed before suggesting progression.' };
  // Compare sets at the same load; a changed exercise name or mode has its own history.
  const best = [...completed].sort((a, b) => (b.kg ?? 0) - (a.kg ?? 0) || b.reps! - a.reps!)[0];
  const priorSets = previous?.logs.filter(log => log.done && positive(log.reps) && log.kg === best.kg && areComparableSetEfforts(log, best)) ?? [];
  const priorReps = priorSets.length ? Math.max(...priorSets.map(log => log.reps!)) : null;
  const previousLabel = { kg: best.kg, reps: best.reps! };
  const decline = priorReps !== null && priorReps - best.reps! >= 2;
  const failedRange = completed.some(log => log.reps! < range[0] && log.rir !== null && log.rir <= 1);
  if (decline || failedRange) return {
    ...base, previous: previousLabel, kind: 'reduce', title: 'Keep it lighter today',
    cue: 'Repeat a comfortable load, or reduce about 5% if the warm-up feels heavy.',
    reason: decline ? 'Reps fell at the same load. Prioritize recovery and technique.' : 'The last session fell short of the planned range near your limit.',
  };
  if (context.volleyballWithin24Hours && lowerBody(exercise)) return {
    ...base, previous: previousLabel, kind: 'hold', sportHold: true, title: 'Protect volleyball quality', cue: 'Keep your load. Leave 2–3 reps in reserve; skip extra leg sets.',
    kg: best.kg ?? undefined, reps: Math.max(range[0], Math.min(range[1], best.reps!)), reason: 'Volleyball is within 24 hours; avoid chasing lower-body fatigue.',
  };
  const recent = history.slice(-2);
  // Honor an explicitly prescribed fractional reserve. An RPE prescription
  // supplies an equivalent target only; it never invents the athlete's effort.
  const requiredRir = Math.max(1, exercise.targetRir ?? (exercise.targetRpe != null ? 10 - exercise.targetRpe : 2));
  const fullUpperRange = recent.length === 2 && recent[0].sessionId !== recent[1].sessionId && recent[0].date !== recent[1].date && recent.every(({ exercise: prior, reduced }) => {
    if (reduced) return false;
    const oldRange = repRange(prior.target);
    const reserve = Math.max(requiredRir, prior.targetRir ?? (prior.targetRpe != null ? 10 - prior.targetRpe : 0));
    return oldRange && !prior.stoppedForPain && prior.logs.length >= Math.max(exercise.sets ?? 1, prior.sets ?? 1)
      && prior.logs.every(log => log.done && !log.formBreak && log.kg === best.kg && positive(log.reps)
        && log.reps >= Math.max(range[1], oldRange[1]) && validRir(log.rir) && log.rir >= reserve);
  });
  if (fullUpperRange && exercise.mode === 'weight' && positive(best.kg)) {
    const increment = validLoadIncrement(context.loadIncrementKg) ? context.loadIncrementKg : exerciseLoadIncrement(exercise);
    if (positive(increment)) {
      const desired = increment;
      const increase = round(best.kg + desired, 3);
      if (increase <= best.kg * 1.05 + 0.0001) return {
        ...base, previous: previousLabel, kind: 'load', title: `${number(increase)} kg × ${range[0]}`, kg: increase, reps: range[0],
        cue: 'Only increase after every rep was technically sound. Use the smallest practical increment and start at the bottom of the range. Holding is always fine.', reason: requiredRir === 2 ? 'All sets reached the top of the range with 2+ reps in reserve in two sessions.' : `All planned sets reached the top of the range with at least ${requiredRir} rep in reserve in two comparable sessions.`,
      };
    }
  }
  const easy = latest!.logs.length >= Math.max(exercise.sets ?? 1, latest!.sets ?? 1) && latest!.logs.every(log => log.done && !log.formBreak && positive(log.reps)
    && log.reps >= range[0] && log.reps <= range[1] && log.kg === best.kg
    && (exercise.mode === 'bodyweight' || positive(log.kg)) && validRir(log.rir) && log.rir >= requiredRir);
  if (easy && best.reps! < range[1]) return {
    ...base, previous: previousLabel, kind: 'reps', title: `${best.kg == null ? '' : `${number(best.kg)} kg × `}${best.reps! + 1} reps`,
    kg: best.kg ?? undefined, reps: best.reps! + 1, cue: 'Keep the load. Try one extra controlled rep.', reason: 'You stayed inside the range with reps in reserve.',
  };
  return { ...base, previous: previousLabel, kind: 'hold', ...(fullUpperRange && exercise.mode === 'weight' ? { stepTooLarge: true } : {}), title: 'Repeat with quality', kg: best.kg ?? undefined, reps: Math.max(range[0], Math.min(range[1], best.reps!)), cue: 'Keep the load and rep range. Leave about 2 reps in reserve.', reason: fullUpperRange ? 'The next available weight step is too large; keep building control.' : 'Build consistent sets before increasing load. Record reps in reserve when useful.' };
}

export function getWeightSummary(records: readonly ReportNutritionRecord[], today: string, profileWeight?: number): WeightSummary {
  const daily = new Map<string, number[]>();
  for (const record of records) {
    if (!validDate(record.date) || record.date > today) continue;
    const parsed = NutritionPayloadSchema.safeParse(record.payload);
    if (parsed.success && parsed.data.kind === 'weight') daily.set(record.date, [...(daily.get(record.date) ?? []), parsed.data.kg]);
  }
  const points = [...daily].map(([date, weights]) => ({ date, kg: weights.reduce((sum, kg) => sum + kg, 0) / weights.length })).sort((a, b) => a.date.localeCompare(b.date));
  const buckets = new Map<string, WeightPoint[]>();
  for (const point of points) { const week = reportWeekStart(point.date); buckets.set(week, [...(buckets.get(week) ?? []), point]); }
  const weeks: WeightWeek[] = [...buckets].map(([date, checks]) => ({ date, kg: round(checks.reduce((sum, p) => sum + p.kg, 0) / checks.length, 2), days: checks.length, adequate: checks.length >= 3 && checks.at(-1)!.date >= shiftReportDate(checks[0].date, 3) }));
  const week = weeks.find(item => item.date === reportWeekStart(today));
  const completeWeeks = [3, 2, 1].map(n => weeks.find(item => item.date === shiftReportDate(reportWeekStart(today), -7 * n)));
  const adequatelySampled = completeWeeks.every(item => item?.adequate);
  const stableThreeWeeks = adequatelySampled && Math.max(...completeWeeks.map(item => item!.kg)) - Math.min(...completeWeeks.map(item => item!.kg)) <= 0.200001;
  // Two non-overlapping seven-day windows, not two isolated weigh-ins.
  const last14 = points.filter(point => point.date >= shiftReportDate(today, -13));
  const rollingWeeks = [
    last14.filter(point => point.date < shiftReportDate(today, -6)),
    last14.filter(point => point.date >= shiftReportDate(today, -6)),
  ];
  const adequateWindow = (checks: WeightPoint[]) => checks.length >= 3
    && checks.at(-1)!.date >= shiftReportDate(checks[0].date, 3);
  const averages = rollingWeeks.map(checks => checks.reduce((sum, check) => sum + check.kg, 0) / checks.length);
  const stableTwoWeeks = rollingWeeks.every(adequateWindow)
    && last14[0].date <= shiftReportDate(today, -11)
    && last14.at(-1)!.date >= shiftReportDate(today, -3)
    && Math.abs(averages[1] - averages[0]) <= 0.100001;
  const recent = weeks.filter(item => item.adequate && item.date >= shiftReportDate(today, -30));
  return {
    points, weeks, current: points.at(-1)?.kg ?? (positive(profileWeight) ? profileWeight : null),
    weeklyAverage: week?.kg ?? null, weeklyDays: week?.days ?? 0,
    change30Days: recent.length >= 2 ? round(recent.at(-1)!.kg - recent[0].kg, 2) : null,
    stableThreeWeeks, stableTwoWeeks,
    insight: stableTwoWeeks ? 'Seven-day average weight has been stable for about 2 weeks. Consider +150–200 kcal/day, then review the trend.'
      : stableThreeWeeks ? 'Weight has been stable across 3 recorded weeks. Review current check-ins before changing intake.' : null,
  };
}

function inferredJumpType(name: string): JumpEntry['type'] | null {
  if (/approach|spike jump/i.test(name)) return 'approach';
  if (/block jump/i.test(name)) return 'block';
  // A paused squat jump is a different test from a standing countermovement jump.
  // Keep its records in the exercise chart instead of merging testing protocols.
  if (/standing|countermovement|\bcmj\b/i.test(name)) return 'standing';
  return null;
}
export function getJumpSummaries(sessions: readonly ReportSession[], jumps: readonly JumpEntry[], today: string): JumpSummary[] {
  const series = new Map<string, { type: JumpEntry['type']; measurement: JumpEntry['measurement']; points: JumpSummary['points'] }>();
  const add = (type: JumpEntry['type'], measurement: JumpEntry['measurement'], point: JumpSummary['points'][number]) => {
    const key = `${type}:${measurement}`;
    const group = series.get(key) ?? { type, measurement, points: [] };
    group.points.push(point); series.set(key, group);
  };
  // Video estimates remain available in the log, but do not become confirmed
  // PRs, trends or improvements alongside directly measured tests.
  for (const jump of jumps) if (jump.source !== 'video-estimate' && validDate(jump.date) && jump.date <= today && positive(jump.cm)) add(jump.type, jump.measurement, { date: jump.date, cm: jump.cm, id: jump.id });
  for (const session of savedSessions(sessions, today)) for (const exercise of session.exercises) {
    if (exercise.preparationOnly || exercise.quantityUnit || /assisted.*pull.?up|pull.?up.*assisted/i.test(exercise.name)) continue;
    const type = inferredJumpType(exercise.name);
    if (!type || !exercise.measurement || exercise.measurement === 'distance') continue;
    const values = measuredSets(exercise).map(log => log.measurementCm!);
    if (values.length) add(type, exercise.measurement, { date: session.date, cm: Math.max(...values) });
  }
  return [...series.values()].map(group => {
    // A day's best result is the comparable daily measurement.
    const days = new Map<string, JumpSummary['points'][number]>();
    for (const point of group.points) if (!days.has(point.date) || days.get(point.date)!.cm < point.cm) days.set(point.date, point);
    const points = [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
    const recent = points.filter(p => p.date >= shiftReportDate(today, -29));
    return { ...group, points, current: points.at(-1)!.cm, best: Math.max(...points.map(p => p.cm)), change30Days: recent.length >= 2 ? round(recent.at(-1)!.cm - recent[0].cm) : null };
  }).sort((a, b) => ['standing', 'approach', 'block'].indexOf(a.type) - ['standing', 'approach', 'block'].indexOf(b.type) || a.measurement.localeCompare(b.measurement));
}

export interface ApproachAdvantagePoint {
  date: string;
  standingCm: number;
  approachCm: number;
  advantageCm: number;
  advantagePercent: number;
  standingId: string;
  approachId: string;
  standingReachCm: number;
  conditions: string;
}
export interface ApproachAdvantageSummary {
  latest: ApproachAdvantagePoint | null;
  points: ApproachAdvantagePoint[];
  change30Days: number | null;
}

/** Compare matched measured heights, never unrelated lifetime bests.
 * Unpaired legacy records qualify only when the same day/setup has exactly one
 * standing and one approach result. Ambiguous tests and estimates stay in the log.
 */
export function getApproachAdvantage(jumps: readonly JumpEntry[], today: string): ApproachAdvantageSummary {
  const groups = new Map<string, JumpEntry[]>();
  for (const jump of jumps) {
    if (jump.source === 'video-estimate' || jump.measurement !== 'height'
      || !['standing', 'approach'].includes(jump.type) || !validDate(jump.date)
      || jump.date > today || !positive(jump.cm) || !positive(jump.standingReachCm) || !positive(jump.touchCm)) continue;
    const key = jump.testId ? `test:${jump.testId}` : JSON.stringify([jump.date, jump.standingReachCm, jump.conditions ?? '']);
    groups.set(key, [...(groups.get(key) ?? []), jump]);
  }
  const points: ApproachAdvantagePoint[] = [];
  for (const entries of groups.values()) {
    const standing = entries.filter(entry => entry.type === 'standing');
    const approach = entries.filter(entry => entry.type === 'approach');
    if (standing.length !== 1 || approach.length !== 1) continue;
    const a = standing[0], b = approach[0];
    if (a.date !== b.date || a.standingReachCm !== b.standingReachCm || (a.conditions ?? '') !== (b.conditions ?? '')) continue;
    const advantageCm = round(b.cm - a.cm, 3);
    points.push({ date: a.date, standingCm: a.cm, approachCm: b.cm, advantageCm,
      advantagePercent: round(advantageCm / a.cm * 100), standingId: a.id, approachId: b.id,
      standingReachCm: a.standingReachCm!, conditions: a.conditions ?? '' });
  }
  // Date-only records cannot order multiple tests within a day. Do not choose a
  // favorable pair: omit ambiguous days until the athlete records a new test.
  const perDay = new Map<string, ApproachAdvantagePoint[]>();
  for (const point of points) perDay.set(point.date, [...(perDay.get(point.date) ?? []), point]);
  const ordered = [...perDay.values()].filter(day => day.length === 1).map(day => day[0]).sort((a, b) => a.date.localeCompare(b.date));
  const latest = ordered.at(-1) ?? null;
  const comparable = latest ? ordered.filter(point => point.date >= shiftReportDate(today, -29)
    && point.standingReachCm === latest.standingReachCm && point.conditions === latest.conditions) : [];
  return { latest, points: ordered, change30Days: comparable.length >= 2 ? round(latest!.advantageCm - comparable[0].advantageCm, 3) : null };
}

/** Estimated 1RM is intentionally limited to 2–10 completed weighted reps. */
export function estimateOneRepMax(kg: number, reps: number): number | null {
  return positive(kg) && Number.isInteger(reps) && reps >= 2 && reps <= 10 ? round(kg * (1 + reps / 30)) : null;
}
export function getPersonalRecords(sessions: readonly ReportSession[], today: string): PersonalRecord[] {
  const records = new Map<string, PersonalRecord>();
  function consider(exercise: LoggedExercise, session: Pick<ReportSession, 'id' | 'date'>, kind: PersonalRecord['kind'], value: number, unit: PersonalRecord['unit'], context: string, qualifier = '') {
    const key = `${identity(exercise)}:${kind}:${qualifier}`;
    const old = records.get(key);
    const equipment = normalizeEquipmentLabel(exercise.equipmentLabel) ? exercise.equipmentLabel!.trim().replace(/\s+/g, ' ') : undefined;
    if (!old || value > old.value) records.set(key, { key, exerciseKey: exercise.exerciseId ?? exercise.key, name: exercise.name, kind, value: round(value), unit, date: session.date, sessionId: session.id, context: equipment ? `${context} · ${equipment}` : context, isNew: !!old && (old.sessionId !== session.id || old.isNew) });
  }
  for (const session of savedSessions(sessions, today)) for (const exercise of session.exercises) {
    if (exercise.preparationOnly || exercise.quantityUnit || /assisted.*pull.?up|pull.?up.*assisted/i.test(exercise.name)) continue;
    if (exercise.measurement) {
      for (const log of measuredSets(exercise)) consider(exercise, session, exercise.measurement, log.measurementCm!, 'cm', `${exercise.measurement === 'touch' ? 'Highest touch' : exercise.measurement === 'distance' ? 'Jump distance' : 'Jump height'} · ${log.reps ?? 1} reps`);
      continue;
    }
    if (exercise.mode === 'bodyweight') {
      for (const log of exercise.logs.filter(log => log.done && positive(log.reps))) {
        consider(exercise, session, 'reps', log.reps!, 'reps', positive(log.kg) ? `With ${number(log.kg)} kg added` : 'Bodyweight', String(log.kg ?? 0));
        if (positive(log.kg)) consider(exercise, session, 'weight', log.kg, 'kg', `Added load · ${log.reps} reps`);
      }
      continue;
    }
    if (exercise.mode !== 'weight') continue;
    const logs = strengthSets(exercise);
    for (const log of logs) {
      consider(exercise, session, 'weight', log.kg!, 'kg', `${log.reps} reps`);
      consider(exercise, session, 'reps', log.reps!, 'reps', `At ${number(log.kg!)} kg`, String(log.kg));
      const estimate = isOneRepMaxExercise(exercise) ? estimateOneRepMax(log.kg!, log.reps!) : null;
      if (estimate !== null) consider(exercise, session, 'estimated-1rm', estimate, 'kg', `Estimated · ${number(log.kg!)} kg × ${log.reps}`);
    }
    if (logs.length) consider(exercise, session, 'volume', logs.reduce((total, log) => total + log.kg! * log.reps!, 0), 'kg', 'One-session logged volume');
  }
  return [...records.values()].sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
}

export function getPerformanceSummary({ sessions, activities = [], plan = [], nutritionRecords = [], performance, today, bodyWeight }: {
  sessions: readonly ReportSession[]; activities?: readonly ActivityRecord[]; plan?: readonly ReportPlanDay[];
  nutritionRecords?: readonly ReportNutritionRecord[]; performance?: Pick<PerformanceData, 'jumps' | 'readiness'>; today: string; bodyWeight?: number;
}): PerformanceSummary {
  const saved = savedSessions(sessions, today);
  const month = saved.filter(s => s.date >= shiftReportDate(today, -29));
  const weekStart = reportWeekStart(today);
  const week = saved.filter(s => s.date >= weekStart);
  const liveActivities = activities.filter(record => record.activity.deletedAt === null && record.activity.date <= today);
  const volleyballSessions = month.filter(s => /volleyball/i.test(s.name)).length + liveActivities.filter(record => record.activity.date >= shiftReportDate(today, -29) && /volleyball/i.test(record.activity.name)).length;
  const records = getPersonalRecords(saved, today);
  const weight = getWeightSummary(nutritionRecords, today, bodyWeight);
  const jumps = getJumpSummaries(saved, performance?.jumps ?? [], today);
  for (const jump of jumps) {
    const best = jump.points.find(point => point.cm === jump.best)!;
    records.push({ key: `manual-jump:${jump.type}:${jump.measurement}`, exerciseKey: `jump:${jump.type}`, name: `${jump.type[0].toUpperCase()}${jump.type.slice(1)} jump`, kind: jump.measurement, value: jump.best, unit: 'cm', date: best.date, context: jump.measurement === 'height' ? 'Jump height' : 'Highest touch', isNew: jump.points.some(point => point.date < best.date && point.cm < best.cm) });
  }
  records.sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));
  const gymSessions = month.filter(isGymTraining).length;
  const gymDays = new Set(month.filter(isGymTraining).map(session => session.date)).size;
  // Current plan weekdays do not establish what was prescribed on historical dates.
  const volume = (items: readonly ReportSession[]) => items.reduce((total, s) => total + s.exercises.filter(e => !e.preparationOnly && e.mode === 'weight' && !e.measurement && !e.quantityUnit && !/assisted.*pull.?up|pull.?up.*assisted/i.test(e.name)).reduce((sum, e) => sum + strengthSets(e).reduce((n, log) => n + log.kg! * log.reps!, 0), 0), 0);
  const setCount = (items: readonly ReportSession[]) => items.reduce((total, s) => total + s.exercises.filter(e => !e.preparationOnly).reduce((n, e) => n + e.logs.filter(l => l.done).length, 0), 0);
  const last7 = saved.filter(s => s.date >= shiftReportDate(today, -6));
  const before7 = saved.filter(s => s.date >= shiftReportDate(today, -13) && s.date < shiftReportDate(today, -6));
  const recentActivities = liveActivities.filter(r => r.activity.date >= shiftReportDate(today, -6));
  const oldSets = setCount(before7), newSets = setCount(last7);
  const sampled = new Set(last7.map(s => s.date)).size >= 2 && new Set(before7.map(s => s.date)).size >= 2 && oldSets > 0;
  const setIncrease = sampled ? (newSets - oldSets) / oldSets : null;
  const oldVolume = volume(before7), currentVolume = volume(last7);
  const volumeIncrease = sampled && oldVolume > 0 ? (currentVolume - oldVolume) / oldVolume : null;
  const hardMinutes = recentActivities.filter(r => r.activity.intensity === 'hard').reduce((sum, r) => sum + r.activity.durationMinutes, 0);
  const readiness = performance?.readiness.filter(r => r.date === today).at(-1);
  const load: PerformanceSummary['load'] = readiness && (readiness.energy === 'low' || readiness.soreness === 'high')
    ? { level: 'higher', label: 'Take it easier', cue: 'Your check-in suggests a lighter day. Reduce load or a set if movement quality drops.' }
    : sampled && ((setIncrease ?? 0) > 0.2 || (volumeIncrease ?? 0) > 0.2 || hardMinutes >= 90)
      ? { level: 'higher', label: 'More work recorded', cue: 'More sets, weighted work or hard activity recorded. Keep jumps crisp and avoid adding extra leg volume.' }
      : sampled ? { level: 'steady', label: (setIncrease ?? 0) < -0.2 ? 'Less recorded load' : 'Recorded load is steady', cue: (setIncrease ?? 0) < -0.2 ? 'Fewer sets were recorded than last week. This alone does not measure recovery.' : 'Recorded set count is similar to last week. Let warm-up quality guide today.' }
        : last7.length + recentActivities.length ? { level: 'limited', label: 'Building a baseline', cue: 'More consistent logs are needed to compare load. This is not a recovery assessment.' }
          : { level: 'unknown', label: 'No load baseline', cue: 'Log training and how you feel to build context. Recovery cannot be inferred from missing logs.' };
  const strengthChanges: PerformanceSummary['strengthChanges'] = [];
  const exerciseGroups = new Map<string, { date: string; exercise: LoggedExercise }[]>();
  for (const session of month) for (const exercise of session.exercises) if (!exercise.preparationOnly && exercise.mode === 'weight' && !exercise.measurement && !exercise.quantityUnit && !/assisted.*pull.?up|pull.?up.*assisted/i.test(exercise.name) && strengthSets(exercise).length) exerciseGroups.set(identity(exercise), [...(exerciseGroups.get(identity(exercise)) ?? []), { date: session.date, exercise }]);
  for (const [exerciseId, items] of exerciseGroups) {
    const first = items[0], last = items.at(-1)!;
    if (first.date === last.date) continue;
    const firstLogs = items.filter(item => item.date === first.date).flatMap(item => strengthSets(item.exercise));
    const lastLogs = items.filter(item => item.date === last.date).flatMap(item => strengthSets(item.exercise));
    const counts = new Set(lastLogs.map(log => log.reps!));
    const matches = [...counts].flatMap(reps => {
      const before = firstLogs.filter(log => log.reps === reps);
      const after = lastLogs.filter(log => log.reps === reps);
      if (!before.length) return [];
      const beforeEfforts = [...new Set(before.map(log => validRir(log.rir) ? log.rir : null))];
      const afterEfforts = [...new Set(after.map(log => validRir(log.rir) ? log.rir : null))];
      return beforeEfforts.flatMap(beforeRir => afterEfforts.flatMap(afterRir => {
        if (beforeRir !== null && afterRir !== null && beforeRir !== afterRir) return [];
        const beforeSets = before.filter(log => (validRir(log.rir) ? log.rir : null) === beforeRir);
        const afterSets = after.filter(log => (validRir(log.rir) ? log.rir : null) === afterRir);
        const previous = Math.max(...beforeSets.map(log => log.kg!));
        const current = Math.max(...afterSets.map(log => log.kg!));
        const effort = beforeRir !== null && afterRir !== null ? 'matched' as const : 'unrecorded' as const;
        const rir = effort === 'matched' ? beforeRir : null;
        const sessionCount = new Set(items.filter(item => strengthSets(item.exercise).some(log => log.reps === reps
          && (rir === null || log.rir === rir))).map(item => item.date)).size;
        return [{ id: exerciseId, name: last.exercise.name, previous, current, reps, previousDate: first.date, currentDate: last.date,
          sessionCount, equipmentLabel: last.exercise.equipmentLabel?.trim().replace(/\s+/g, ' ') || undefined, effort, rir,
          percent: round((current - previous) / previous * 100), observations: beforeSets.length + afterSets.length }];
      }));
    });
    // Prefer the most observed fixed-rep comparison, including declines. Never
    // choose a rep cohort or movement because its percentage gain is larger.
    const chosen = matches.sort((a,b) => b.observations-a.observations || (a.effort === 'matched' ? 0 : 1)-(b.effort === 'matched' ? 0 : 1) || a.reps-b.reps)[0];
    if (chosen) { const { observations: _count, ...change } = chosen; strengthChanges.push(change); }
  }
  strengthChanges.sort((a,b) => a.name.localeCompare(b.name) || a.reps-b.reps);
  const jumpImprovement = jumps.find(j => j.measurement === 'height' && (j.change30Days ?? 0) > 0);
  const bestStrength = strengthChanges.find(item => item.percent > 0);
  const approachAdvantage = getApproachAdvantage(performance?.jumps ?? [], today).latest;
  const insights = [
    weight.insight,
    jumpImprovement ? `${jumpImprovement.type[0].toUpperCase()}${jumpImprovement.type.slice(1)} jump is up ${number(jumpImprovement.change30Days!)} cm across recorded tests.` : null,
    approachAdvantage && approachAdvantage.date >= shiftReportDate(today, -29)
      ? `Approach Advantage: ${approachAdvantage.advantageCm > 0 ? '+' : ''}${number(approachAdvantage.advantageCm)} cm from matched reach tests on ${approachAdvantage.date}. This describes that test, not a training effect.` : null,
    bestStrength ? strengthChangeInsight(bestStrength) : null,
    load.level === 'higher' ? load.cue : null,
  ].filter((item): item is string => item !== null).slice(0, 3);
  return { weight, jumps, records, strengthChanges, gymSessions, gymDays, volleyballSessions, consistencyPercent: null, weeklyVolumeKg: round(volume(week)), weeklySets: setCount(week), load, insights };
}

/** What changed, its recorded basis, and one optional next step. Never a recovery verdict. */
export function strengthChangeInsight(change: StrengthChange): string {
  const difference = change.current - change.previous;
  return `${change.name}: ${difference > 0 ? '+' : ''}${number(difference)} kg at ${change.reps} reps, ${change.previousDate} → ${change.currentDate}${change.equipmentLabel ? ` · ${change.equipmentLabel}` : ''}. ${change.effort === 'matched' ? `RIR ${change.rir} in both comparisons` : 'Effort was not recorded for both comparisons'}; ${change.sessionCount} recorded training days. Repeat the same setup and rep target before changing load.`;
}
