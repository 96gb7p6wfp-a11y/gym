import { useState, type MouseEvent } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui';
import { ELITE_PHASES } from './elite-program';
import { previewV12, previewV10 } from './master-program-upgrade';
import { CalendarFields, weekdays } from './AthleteSchedule';
import { arrangeAthleteWeek, calendarMinutes, calendarProblem, initialCalendar, type CalendarSetup } from './athlete-calendar';
import { getCalendarMatch, saveCalendarMatch, sundayForDate } from './coach-schedule';
import { masterWeekStart } from './volleyball-master-plan';
import { fitWorkoutWindow } from './pre-workout';
import { resolveV10Plan, V10_PHASES } from './volleyball-v10-plan';
import { effectiveTrainingGuidance } from './training-guidance';
import { ProgramDayPreview } from './V9ProgramUpgrade';

function Progression({ adaptive, elite }: { adaptive: boolean; elite: boolean }) {
  if (elite) return <details className="v9-upgrade__day">
    <summary><span><strong>Eight-week progression</strong><small>Deload in week 4 · Test in week 8</small></span></summary>
    {ELITE_PHASES.map(([week, title, advice]) => <p key={week}><strong>Week {week} · {title}</strong><br />{advice}</p>)}
    <p>Use the same equipment and log reps in reserve. Weights advance only after two complete, controlled sessions. The base week continues after testing.</p>
  </details>;
  return <><details className="v9-upgrade__day">
    <summary><span><strong>{adaptive ? 'V11 · Adaptive coaching' : 'V10.1 · Jump and speed options'}</strong><small>Choose for one session in Ready to Train</small></span></summary>
    <p><strong>Tuesday · Court only</strong><br />Up to 3 × 2 approach jumps and 3 × 5 m accelerations. Skip extra jumping when practice already covers it. Leave clear space to slow down.</p>
    {adaptive ? <p><strong>Wednesday · Fresh legs only</strong><br />Up to six standing jumps. Test under the same conditions every 4–6 weeks and record only measured results. Count practice and match jumps in your sport log.</p> : <p><strong>Wednesday · Before countermovement jumps</strong><br />Start with 1 × 10 low pogos. Only move to 2 × 10 if you feel comfortable through the next morning. Skip after heavy jumping or with calf or Achilles discomfort.</p>}
    <p><strong>Sunday · Recovered, no match</strong><br />Standing calf hold 2 × 30 sec and supported split-squat hold 2 × 20 sec per side. Choose either or both.</p>
    <p>Rest 2–3 minutes between explosive sets. Stop if height, speed or control drops. Week 5 omits the extras. Week 8 keeps only approach testing from these options.</p>
  </details><details className="v9-upgrade__day">
    <summary><span><strong>Eight-week progression</strong><small>Recovery in week 5 · Reassess in week 8</small></span></summary>
    {V10_PHASES.map(([week, title, advice]) => <p key={week}><strong>Week {week} · {title}</strong><br />{advice}</p>)}
    <p>{adaptive ? 'Use the displayed effort. Record RIR after each set. ' : 'Keep 1–2 reps in reserve. '}Consider a small load increase only after every working set reaches the top of the range with clean technique and enough reserve. Stop explosive sets if speed or control drops.</p>
    <p>After week 8 the base schedule continues. Missed sessions stay missed.</p>
  </details></>;
}

export function V10ProgramUpgrade({ elite = false, adaptive = false, profile, today, onApply, onClose, onGuidance, disabled }: {
  elite?: boolean; adaptive?: boolean; profile: Parameters<typeof previewV10>[0]; today: string; onApply: (setup?: CalendarSetup) => Promise<boolean>; onGuidance?: () => void; onClose: () => void; disabled: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const guidance = effectiveTrainingGuidance(profile);
  const [calendar, update] = useState(() => initialCalendar(profile.volleyballSchedule));
  const thisWeek = masterWeekStart(today);
  const nextWeek = new Date(Date.parse(thisWeek) + 7 * 86400000).toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState(today === thisWeek ? thisWeek : nextWeek);
  const sunday = sundayForDate(startDate);
  const [editedMatch, setMatch] = useState<CalendarSetup['match']>();
  const savedMatch = getCalendarMatch(profile.masterProgram, sunday);
  const match = editedMatch?.date === sunday ? editedMatch : profile.coachRecords?.calendarMatches?.find(item => !profile.masterProgram && item.date === sunday) ?? savedMatch;
  const setup = elite ? { startDate, calendar, match: editedMatch?.date === sunday ? editedMatch : undefined } : undefined;
  const invalid = elite && calendarProblem(calendar);
  const week = elite ? previewV12(profile) : previewV10(profile, adaptive);
  const settings = saveCalendarMatch({ version: 1, revision: '10', matchWeeks: [], startDate,
    dailyReadiness: profile.masterProgram?.dailyReadiness, clearance: guidance,
    calendarMatches: profile.masterProgram?.calendarMatches ?? profile.coachRecords?.calendarMatches,
    ...(elite ? { eliteV12: true, athleteCalendar: calendar } : adaptive ? { adaptiveV11: true } : {}) }, match);
  const planned = elite && !invalid ? arrangeAthleteWeek(week, calendar) : week;
  const preview = resolveV10Plan(planned, settings, startDate, 1).map((day, i) => elite ? fitWorkoutWindow(day, calendarMinutes(calendar, i)) : day);
  const drafts = profile.sessionDrafts?.filter(item => item.date >= today && item.customized !== false).length ?? 0;
  async function apply() {
    setBusy(true);
    try {
      if (!await onApply(setup)) setError('Could not save programme. Please retry after checking storage.');
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save programme.'); }
    finally { setBusy(false); }
  }
  return <Dialog open onOpenChange={(open: boolean) => { if (!open && !busy) onClose(); }}>
    <DialogContent className="app-dialog v9-upgrade-sheet">
      <DialogHeader className=""><DialogTitle className="">{elite ? 'Volleyball strength & jump' : adaptive ? 'V11 Adaptive Coaching' : 'V10 Volleyball Athlete Programme'}</DialogTitle>
        <DialogDescription className="">Review the full week before switching. {elite ? 'Three gym days for jump height, strength and muscle. Week one begins ' + startDate : adaptive && profile.masterProgram?.revision === '10' ? 'Your current block continues. Changes apply from' : 'Week 1 starts this week and changes apply from'}{!elite && ' ' + today}.</DialogDescription></DialogHeader>
      {elite && <>
        <div className="calendar-fields">
          <label>First training week<select value={startDate} onChange={event => { setStartDate(event.target.value); setMatch(undefined); }}>
            <option value={thisWeek}>This week · {thisWeek}</option>
            <option value={nextWeek}>Next Monday · {nextWeek}</option>
          </select></label>
          <CalendarFields calendar={calendar} update={update} />
          <label><input type="checkbox" checked={match.scheduled} onChange={event => setMatch({ ...match, scheduled: event.target.checked })} />
            Sunday match · {sunday}</label>
          {match.scheduled && <label>Match time · optional<input type="time" value={match.startTime ?? ''} onChange={event => setMatch({ ...match, startTime: event.target.value })} /></label>}
        </div>
        <p>Keep Saturday easy. Add future matches in Training plan. After hard practice or a poor night’s sleep, choose a lighter day before starting.</p>
      </>}
      {!elite && <div className="v9-upgrade__facts">
        {adaptive && <p><strong>Monday and Wednesday first</strong><span>Thursday builds muscle. Sunday is supplemental. Choose a shorter day during exams. Loads use your logged sets, effort and recovery. No throws or indoor sprints.</span></p>}
        <p><strong>Four gym days · two practices</strong><span>Stationary gym drills. Full approaches and acceleration only on court. Each gym session includes a dynamic warm-up and optional cooldown.</span></p>
        <p><strong>Saturday stays easy</strong><span>A scheduled Sunday match replaces Lower B. Otherwise train legs only when recovered.</span></p>
      </div>}
      {(guidance?.heavyLifting !== 'cleared' || guidance.impact !== 'cleared') && <div>
        <p role="status">Only eligible exercises are shown. Your current guidance limits heavy lifting or impact work.</p>
        {onGuidance && <button className="text-button" type="button" onClick={onGuidance}>Review training guidance</button>}
      </div>}
      {!invalid && preview.map((day, i) => <ProgramDayPreview key={day.programSessionId} day={day} label={weekdays[i]} />)}
      <Progression adaptive={adaptive} elite={elite} />
      <p>Your current programme, weekly edits and {drafts} upcoming custom date edits will be saved for restore. The new plan uses its own prescriptions. Active workouts, history, measurements and meals stay unchanged.</p>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="btn full" disabled={busy || disabled || !!invalid} onClick={apply}>Apply {elite ? 'volleyball' : adaptive ? 'V11' : 'V10'} programme</button>
      <button type="button" className="btn secondary full" disabled={busy} onClick={onClose}>Keep current programme</button>
    </DialogContent>
  </Dialog>;
}

export function V10Settings({ elite = false, adaptive = false, onRestore, onCalendar, disabled }: {
  elite?: boolean; adaptive?: boolean; onRestore?: () => Promise<boolean>; onCalendar: () => void; disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  return <section className="master-program v9-upgrade-sheet">
    <h3>{elite ? 'Volleyball strength & jump' : adaptive ? 'V11 Adaptive Coaching' : 'V10 Volleyball Athlete Programme'}</h3>
    <Progression adaptive={adaptive} elite={elite} />
    <button className="text-button" type="button" onClick={onCalendar}>Sunday match schedule</button>
    {onRestore && <button className="text-button" type="button" disabled={disabled} onClick={() => setOpen(true)}>Restore previous program</button>}
    <AlertDialog open={open} onOpenChange={setOpen}><AlertDialogContent className="app-dialog">
      <AlertDialogHeader className=""><AlertDialogTitle className="">Restore your previous program?</AlertDialogTitle>
        <AlertDialogDescription className="">Return to the saved plan and date edits. Current weekly changes will be replaced. History, active workouts and measurements stay unchanged.</AlertDialogDescription></AlertDialogHeader>
      <AlertDialogFooter className=""><AlertDialogCancel className="">Keep {elite ? 'V12' : adaptive ? 'V11' : 'V10'}</AlertDialogCancel>
        <AlertDialogAction className="" disabled={disabled} onClick={async (event: MouseEvent<HTMLButtonElement>) => { event.preventDefault(); if (await onRestore?.()) setOpen(false); }}>Restore previous program</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent></AlertDialog>
  </section>;
}
