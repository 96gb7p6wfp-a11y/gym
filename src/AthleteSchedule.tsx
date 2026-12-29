import { useState } from 'react';
import { arrangeAthleteWeek, changedWeek, calendarProblem, type AthleteCalendar, type ScheduleChange } from './athlete-calendar';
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
    <details><summary>Different practice hours or PE time</summary>
      <label>PE starts · Berlin<input type="time" value={calendar.peTime ?? ''} onChange={event => update({ ...calendar, peTime: event.target.value || undefined })} /></label>
      <label><input style={{display:'inline', width:'auto', minHeight:24, verticalAlign:'middle'}} type="checkbox" checked={!!calendar.secondPractice}
        onChange={event => update({ ...calendar, secondPractice: event.target.checked ? { startTime: calendar.practice.startTime, endTime: calendar.practice.endTime } : undefined })} /> Different hours for the second practice</label>
      {calendar.secondPractice && <div className="calendar-times">{(['startTime','endTime'] as const).map(field =>
        <label key={field}>Second {field === 'startTime' ? 'start' : 'end'}<input type="time" value={calendar.secondPractice![field]} onChange={event =>
          update({ ...calendar, secondPractice: { ...calendar.secondPractice!, [field]: event.target.value } })} /></label>)}</div>}
    </details>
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

const options = { practice:'Practice or time change', cancelled: 'Practice cancelled', missed: 'Missed gym session', exam: 'Exam week · 30 min', match: 'Extra match' };

function ScheduleChanges({ calendar, update, plan }: { calendar: AthleteCalendar; update: (value: AthleteCalendar) => void; plan?: PlanDay[] }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('17:00');
  const [end, setEnd] = useState('19:00');
  const [kind, setKind] = useState<ScheduleChange['kind']>('cancelled');
  const rows = calendar.changes ?? [];
  const weekday = (new Date(date).getUTCDay() + 6) % 7;
  const error = !date ? '' : kind === 'practice' && weekday === 6 ? 'Sunday stays reserved for matches and recovery.'
    : kind === 'practice' && (!time || !end || time >= end) ? 'Choose an end time after practice starts.'
    : kind === 'match' && weekday === 6 ? 'Use the Sunday match calendar for this date.'
    : kind === 'cancelled' && !calendar.practice.days.includes(weekday) ? 'Choose a scheduled practice day.'
    : kind === 'missed' && plan?.[weekday]?.kind !== 'strength' ? 'Choose a gym day.'
    : rows.some(row => row.date === date && (kind === 'exam') === (row.kind === 'exam')) ? 'Remove the existing change first.' : '';
  return <details className="calendar-fields"><summary>One-off changes · {rows.length}</summary>
    <p>Changes apply only to the dates shown. Missed sessions never double the next workout. Extra matches reduce adjacent gym days.</p>
    {rows.map(row => <div className="calendar-change" key={row.date + row.kind}><span>{row.date} · {options[row.kind]} {row.kind === 'practice' ? row.startTime + '–' + row.endTime : row.kind === 'match' && row.startTime}</span>
      <button className="text-button" type="button" aria-label={'Remove ' + row.kind + ' ' + row.date} onClick={() =>
        update({ ...calendar, changes: rows.filter(item => item !== row) })}>Remove</button></div>)}
    <label>Change<select value={kind} onChange={event => setKind(event.target.value as ScheduleChange['kind'])}>
      {Object.entries(options).map(([key,label]) => <option value={key} key={key}>{label}</option>)}</select></label>
    <label>{kind === 'exam' ? 'Any date in exam week · Mon–Sun' : 'Change date'}<input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
    {kind === 'practice' && <>
      <label>Practice starts · Berlin<input type="time" value={time} onChange={event => setTime(event.target.value)} /></label>
      <label>Practice ends · Berlin<input type="time" value={end} onChange={event => setEnd(event.target.value)} /></label>
      <p>Replaces this day’s plan only. If practice moved, also cancel the old date.</p>
    </>}
    {kind === 'match' && <label>Match starts · Berlin<input type="time" value={time} onChange={event => setTime(event.target.value)} /></label>}
    {error && <p role="alert">{error}</p>}
    <button className="btn secondary full" type="button" disabled={!date || !!error || kind === 'match' && !time || rows.length >= 500}
      onClick={() => { const change: ScheduleChange = kind === 'practice' ? { date, kind, startTime:time, endTime:end } : kind === 'match' ? { date, kind, startTime: time } : { date, kind };
        update({ ...calendar, changes: [...rows, change].sort((a,b) => a.date.localeCompare(b.date)) }); setDate(''); }}>Add to schedule preview</button>
  </details>;
}

export function AthleteSchedule({ value, plan, onSave, disabled }: {
  value: AthleteCalendar; plan: PlanDay[]; onSave: (calendar: AthleteCalendar) => Promise<boolean>; disabled: boolean;
}) {
  const [calendar, update] = useState(value);
  const [message, setMessage] = useState('');
  let proposed: PlanDay[] | undefined;
  let problem = calendarProblem(calendar);
  if (!problem) {
    try { proposed = changedWeek(value, calendar) ? arrangeAthleteWeek(plan, calendar) : plan; }
    catch (error) { problem = (error as Error).message; }
  }
  return <section className="training-schedule" aria-label="Athlete calendar">
    <p>Changing weekdays can move gym sessions. One-off changes leave the weekly plan intact. Sunday matches use the match calendar.</p>
    <CalendarFields calendar={calendar} update={next => { setMessage(''); update(next); }} />
    <ScheduleChanges calendar={calendar} plan={proposed} update={next => { setMessage(''); update(next); }} />
    {proposed ? <ul className="calendar-summary" aria-label="Regular week"><li className="calendar-week-label">Regular week · before date changes</li>{proposed.slice(0, 5).map((day, i) => <li key={i}><strong>{weekdays[i].slice(0, 3)}</strong>{day.name}</li>)}</ul>
      : !calendarProblem(calendar) && <p role="alert">{problem}</p>}
    <button className="btn full" type="button" disabled={disabled || !!problem}
      onClick={async () => setMessage(await onSave(calendar) ? 'Schedule saved.' : 'Unable to save schedule. Please try again.')}>Save athlete calendar</button>
    {message && <p role="status">{message}</p>}
  </section>;
}
