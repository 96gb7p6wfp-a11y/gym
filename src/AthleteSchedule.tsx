import { useState } from 'react';
import { arrangeAthleteWeek, calendarProblem, type AthleteCalendar } from './athlete-calendar';
import type { PlanDay } from './workout-customization';
import './schedule.css';

export const weekdays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export function DayPicker({ label, selected, onChange, workdays, disabled }: {
  label: string; selected: number[]; onChange: (days: number[]) => void; workdays?: boolean; disabled?: boolean;
}) {
  return <fieldset className="calendar-days" disabled={disabled}>
    <legend>{label}</legend>
    <div>{weekdays.slice(0, workdays ? 5 : 7).map((day, i) => <button key={day} type="button" aria-label={day}
      aria-pressed={selected.includes(i)}
      onClick={() => onChange(selected.includes(i) ? selected.filter(value => value !== i) : [...selected, i].sort())}>
      {day.slice(0, 3)}</button>)}</div>
  </fieldset>;
}

export function CalendarFields({ calendar, update }: { calendar: AthleteCalendar; update: (next: AthleteCalendar) => void }) {
  const changePractice = (next: Partial<AthleteCalendar['practice']>) => update({ ...calendar, practice: { ...calendar.practice, ...next } });
  return <div className="calendar-fields">
    <DayPicker label="Practice · two weekdays" workdays selected={calendar.practice.days} onChange={days => changePractice({ days })} />
    <div className="calendar-times">
      <label>Start · Berlin<input type="time" required value={calendar.practice.startTime} onChange={event => changePractice({ startTime: event.target.value })} /></label>
      <label>End · Berlin<input type="time" required value={calendar.practice.endTime} onChange={event => changePractice({ endTime: event.target.value })} /></label>
    </div>
    {calendarProblem(calendar) && <p role="alert">{calendarProblem(calendar)}</p>}
    <label>Gym time including warm-up<select value={calendar.minutes ?? 0}
      onChange={event => update({ ...calendar, minutes: Number(event.target.value) as AthleteCalendar['minutes'] || undefined })}>
      <option value="0">Full session</option>
      {[30,45,60].map(minutes => <option value={minutes} key={minutes}>{minutes} minutes</option>)}
    </select></label>
    <DayPicker label="School PE · optional" selected={calendar.peDays} onChange={peDays => update({ ...calendar, peDays })} />
    <DayPicker label="Busy study days · suggest 30 min" selected={calendar.studyDays} onChange={studyDays => update({ ...calendar, studyDays })} />
  </div>;
}

export function AthleteSchedule({ value, plan, onSave, disabled }: {
  value: AthleteCalendar; plan: PlanDay[]; onSave: (calendar: AthleteCalendar) => Promise<boolean>; disabled: boolean;
}) {
  const [calendar, update] = useState(value);
  const [message, setMessage] = useState('');
  let proposed: PlanDay[] | undefined;
  let problem = calendarProblem(calendar);
  if (!problem) {
    try { proposed = arrangeAthleteWeek(plan, calendar); }
    catch (error) { problem = (error as Error).message; }
  }
  return <section className="training-schedule" aria-label="Athlete calendar">
    <p>Changes move existing sessions. Date edits stay saved. Sundays follow your match schedule.</p>
    <CalendarFields calendar={calendar} update={next => { setMessage(''); update(next); }} />
    {proposed ? <ul className="calendar-summary">{proposed.slice(0, 5).map((day, i) => <li key={i}><strong>{weekdays[i].slice(0, 3)}</strong>{day.name}</li>)}</ul>
      : !calendarProblem(calendar) && <p role="alert">{problem}</p>}
    <button className="btn full" type="button" disabled={disabled || !!problem}
      onClick={async () => setMessage(await onSave(calendar) ? 'Schedule saved.' : 'Unable to save schedule. Please try again.')}>Save athlete calendar</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
