import { z } from 'zod';
import type { PlanDay } from './workout-customization';
import type { CalendarMatch } from './coach-schedule';

const days = z.array(z.number().int().min(0).max(6)).max(7).refine(rows => new Set(rows).size === rows.length);
const clock = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(key =>
  Number.isFinite(Date.parse(key)) && new Date(key).toISOString().slice(0, 10) === key);
const exception = z.discriminatedUnion('kind', [
  z.object({ date, kind: z.literal('practice'), startTime: clock, endTime: clock }),
  z.object({ date, kind: z.literal('match'), startTime: clock }),
  z.object({ date, kind: z.literal('cancelled') }),
  z.object({ date, kind: z.literal('missed') }),
  z.object({ date, kind: z.literal('exam') }),
]);
export type ScheduleChange = z.infer<typeof exception>;
export const AthleteCalendarSchema = z.object({
  practice: z.object({
    days: days.refine(values => values.length === 2 && values.every(value => value < 5)),
    startTime: clock, endTime: clock, timeZone: z.literal('Europe/Berlin'),
  }).refine(value => value.endTime > value.startTime),
  peTime: clock.optional(),
  secondPractice: z.object({ startTime: clock, endTime: clock }).refine(row => row.endTime > row.startTime).optional(),
  changes: z.array(exception).max(500).refine(rows =>
    new Set(rows.map(row => row.date + (row.kind === 'exam' ? 'exam' : 'day'))).size === rows.length &&
    rows.every(row => (row.kind !== 'practice' || row.startTime < row.endTime) &&
      (!(row.kind === 'match' || row.kind === 'practice') || new Date(row.date).getUTCDay() !== 0))).optional(),
  peDays: days, studyDays: days,
  minutes: z.union([z.literal(30), z.literal(45), z.literal(60)]).optional(),
});
export type AthleteCalendar = z.infer<typeof AthleteCalendarSchema>;
export interface CalendarSetup {
  calendar: AthleteCalendar;
  startDate: string;
  match?: CalendarMatch;
}
export function initialCalendar(practice?: AthleteCalendar['practice']): AthleteCalendar {
  return {
    practice: practice?.days.length === 2 && practice.days.every(day => day < 5) ? structuredClone(practice)
      : { days: [1, 4], startTime: '20:00', endTime: '22:00', timeZone: 'Europe/Berlin' },
    peDays: [], studyDays: [],
  };
}
export function moveDate(key: string, days: number) {
  return new Date(Date.parse(key) + days * 86400000).toISOString().slice(0, 10);
}
export function schoolWeek(calendar: AthleteCalendar | undefined, key: string) {
  const monday = moveDate(key, -((new Date(key).getUTCDay() + 6) % 7));
  return !!calendar?.changes?.some(row => row.kind === 'exam' && row.date >= monday && row.date <= moveDate(monday, 6));
}
export function dayChange(calendar: AthleteCalendar | undefined, key: string) {
  return calendar?.changes?.find(row => row.kind !== 'exam' && row.date === key);
}
export function nearMatch(calendar: AthleteCalendar | undefined, key: string) {
  return [-1, 1].some(offset => dayChange(calendar, moveDate(key, offset))?.kind === 'match');
}
export function courtAt(calendar: AthleteCalendar | undefined, key: string, fallback: AthleteCalendar['practice']) {
  const day = (new Date(key).getUTCDay() + 6) % 7;
  const change = dayChange(calendar, key);
  if (change?.kind === 'practice') return { startTime: change.startTime, endTime: change.endTime, match: false };
  if (change?.kind === 'match') return { startTime: change.startTime, endTime: '23:59', match: true };
  const practice = calendar?.practice ?? fallback;
  if (change?.kind === 'cancelled' || !practice.days.includes(day)) return;
  const slot = calendar?.secondPractice && day === Math.max(...practice.days) ? calendar.secondPractice : practice;
  return { startTime: slot.startTime, endTime: slot.endTime, match: false };
}
export function calendarMinutes(calendar: AthleteCalendar | undefined, day: number, key?: string) {
  return (key && schoolWeek(calendar, key)) || calendar?.studyDays.includes(day) ? 30 : calendar?.minutes;
}
export function changedWeek(previous: AthleteCalendar, current: AthleteCalendar) {
  const pattern = (row: AthleteCalendar) => [row.practice.days, row.practice.startTime, row.practice.endTime,
    row.secondPractice?.startTime, row.secondPractice?.endTime, row.peDays, row.studyDays];
  return JSON.stringify(pattern(previous)) !== JSON.stringify(pattern(current));
}
export function calendarProblem(calendar: AthleteCalendar) {
  if (calendar.practice.days.length !== 2) return 'Choose two different practice days. Three weekdays stay available for the gym.';
  if (!AthleteCalendarSchema.safeParse(calendar).success) return 'Choose an end time after the start time.';
  return '';
}

/** Keep all five session identities and the protected weekend. Prefer a
 * midweek jump session away from PE and the day before court training.
 * A schedule change must never regenerate or discard personalized lifts. */
export function arrangeAthleteWeek(plan: PlanDay[], input: AthleteCalendar): PlanDay[] {
  const { practice, peDays, studyDays } = AthleteCalendarSchema.parse(input);
  const byId = (id: string) => {
    const row = plan.slice(0, 5).find(day => day.programSessionId === 'v10-' + id);
    if (!row) throw new Error('A custom day replaced a programme session. Restore its session identity before moving weekdays.');
    return structuredClone(row);
  };
  const practiceDays = [...practice.days].sort((a, b) => a - b);
  const gym = [0, 1, 2, 3, 4].filter(i => !practiceDays.includes(i));
  const cost = (i: number) => Math.abs(i - 2) * 2 + Number(i === 4) * 5 + Number(i === 0) * 3
    + Number(peDays.includes(i)) * 30 + Number(studyDays.includes(i)) * 6
    + Number(practiceDays.includes(i + 1)) * 4 + Number(practiceDays.includes(i - 1)) * 2;
  const jumpDay = [...gym].sort((a, b) => cost(a) - cost(b))[0];
  const upperDays = gym.filter(index => index !== jumpDay);
  const week = [...plan];
  week[upperDays[0]] = byId('upper-a');
  week[jumpDay] = byId('lower-a');
  week[upperDays[1]] = byId('upper-b');

  const minutes = (clock: string) => Number(clock.slice(0, 2)) * 60 + Number(clock.slice(3));
  practiceDays.forEach((day, i) => {
    const slot = i && input.secondPractice ? input.secondPractice : practice;
    const times = slot.startTime + '–' + slot.endTime;
    const original = byId(i ? 'friday-sport' : 'tuesday-volleyball');
    const pe = peDays.includes(day);
    week[day] = { ...original, startTime: slot.startTime, durationRange: times,
      minutes: Math.min(600, minutes(slot.endTime) - minutes(slot.startTime)),
      ...(!original.customizedForProgram ? {
        name: pe ? 'School PE + Volleyball' : original.extraSession ? 'Volleyball + optional technique' : 'Volleyball practice',
        note: 'Practice ' + times + '. Log actual playing time and effort.' + (pe ? ' Record PE separately.' : '')
          + ' Skip extra jumps if practice includes lots of jumping.',
      } : {}) };
  });
  return week;
}
