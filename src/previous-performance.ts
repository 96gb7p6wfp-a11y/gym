import { PreviousPerformanceIndex, type HistoryTarget } from './history-cache.ts';
import type { ReportSession } from './weekly-report.ts';

export type PreviousPerformanceExercise = HistoryTarget;

export interface PreviousSetMetric {
  done: boolean;
  kg: number | null;
  reps: number | null;
  seconds: number | null;
  measurementCm?: number | null;
}

export interface PreviousPerformance {
  label: string;
  date: string;
  sessionId: string;
  exerciseKey: string;
  setId: string;
}

const positive = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value) && value > 0;
const nonnegative = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const number = (value: number) => value.toLocaleString('en-GB', { maximumFractionDigits: 2 });

/** A missing metric stays unknown: it is never displayed as zero or a different logging type. */
export function formatPreviousSet(exercise: Pick<PreviousPerformanceExercise, 'mode' | 'measurement' | 'quantityUnit' | 'perSide' | 'prescribedDistanceM'>, log: PreviousSetMetric | null | undefined): string | undefined {
  if (!log?.done) return undefined;
  const side = exercise.perSide ? ' per side' : '';
  if (exercise.measurement) {
    if (!positive(log.measurementCm)) return undefined;
    const metric = exercise.measurement === 'touch' ? 'Maximum touch' : exercise.measurement === 'height' ? 'Jump height' : 'Distance';
    return `${metric} ${number(log.measurementCm)} cm${side}`;
  }
  if (exercise.mode === 'timed') return positive(log.seconds)
    ? `${positive(log.kg) ? `${number(log.kg)} kg · ` : ''}${number(log.seconds)} sec${side}` : undefined;
  if (!positive(log.reps)) return undefined;
  const quantity = `${number(log.reps)} ${exercise.quantityUnit === 'm' ? 'm' : 'reps'}`;
  if (exercise.mode === 'bodyweight' && (log.kg == null || log.kg === 0)) return `${quantity}${side}${exercise.prescribedDistanceM != null && positive(log.seconds) ? ` · ${number(log.seconds)} sec measured` : ''}`;
  if (!nonnegative(log.kg)) return undefined;
  return `${number(log.kg)} kg × ${number(log.reps)}${exercise.quantityUnit === 'm' ? ' m' : ''}${side}`;
}

/** The same set ordinal from the latest comparable completed session, without altering history. */
export function previousPerformance(exercise: PreviousPerformanceExercise, sessions: readonly ReportSession[] | PreviousPerformanceIndex, date: string, excludedSessionId = '', setIndex = 0): PreviousPerformance | undefined {
  const index = sessions instanceof PreviousPerformanceIndex ? sessions : new PreviousPerformanceIndex(sessions);
  const match = index.find(exercise, date, excludedSessionId, setIndex);
  if (!match) return undefined;
  const { session, exercise: previous, log } = match;
  const label = formatPreviousSet(previous, log);
  return label ? { label, date: session.date, sessionId: session.id, exerciseKey: previous.key, setId: log.id } : undefined;
}
