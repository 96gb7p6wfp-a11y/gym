import { useState } from 'react';
import { coachNote } from './training-recap';
import { shiftReportDate } from './weekly-report';

type Props = Omit<Parameters<typeof coachNote>[0], 'startDate' | 'includeReadiness' | 'includeLifts'>;
export function CoachNote(props: Props) {
  const [includeReadiness, setReadiness] = useState(false);
  const [includeLifts, setLifts] = useState(true);
  const [message, setMessage] = useState('');
  const [open, setOpen] = useState(false);
  const note = open ? coachNote({ ...props, startDate: shiftReportDate(props.endDate, -6), includeLifts, includeReadiness }) : '';
  return <details className="coach-note" onToggle={event => { setOpen(event.currentTarget.open); setMessage(''); }}>
    <summary>Prepare a coach update · 7 days</summary>
    {open && <>
      <p>Review before copying. Private notes, body weight and nutrition stay out.</p>
      <label><input type="checkbox" checked={includeLifts} onChange={event => { setLifts(event.target.checked); setMessage(''); }}/>Include exercise names and sets</label>
      <label><input type="checkbox" checked={includeReadiness} onChange={event => { setReadiness(event.target.checked); setMessage(''); }}/>Include energy and soreness</label>
      <textarea aria-label="Coach update preview" readOnly rows={7} value={note} onFocus={event => event.currentTarget.select()}/>
      <button type="button" className="btn btn-secondary" onClick={async () => {
        try { await navigator.clipboard.writeText(note); setMessage('Copied. Paste into your message to a coach.'); }
        catch { setMessage('Select the text above and copy it manually.'); }
      }}>Copy coach update</button>
      {message && <p role="status">{message}</p>}
    </>}
  </details>;
}
