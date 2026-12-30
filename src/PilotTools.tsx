import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './components/ui';
import { liveKey, pilot, pilotKey, switchWorkspace } from './pilot';
import { exportBackup, previewBackup } from './storage';

export function PilotTools({ screen, flush }: { screen: string; flush: () => Promise<boolean> }) {
  const [open, show] = useState(false);
  const [note, edit] = useState('');
  const [message, status] = useState('');
  const [busy, lock] = useState(false);
  async function change(copy = false) {
    lock(true);
    try {
      if (!(await flush())) throw Error('Save pending changes before switching.');
      if (copy) {
        if (localStorage.getItem(pilotKey) !== null) throw Error('A pilot already exists. Resume it or restore a file inside the pilot.');
        const raw = localStorage.getItem(liveKey);
        if (!raw) throw Error('No saved profile yet. Start an empty pilot.');
        previewBackup(exportBackup());
        localStorage.setItem(pilotKey, raw);
      }
      switchWorkspace(!pilot);
    } catch (e) { status(e instanceof Error ? e.message : 'Switch failed. Check free space.'); lock(false); }
  }
  let exists = false;
  try { exists = localStorage.getItem(pilotKey) !== null; } catch { /* switch will show an error */ }
  const report = 'Setline pilot • ' + screen + ' • ' + new Date().toISOString().slice(0,16) + ' UTC\n' + note.trim();
  return <>
    <button className="text-button pilot-button" type="button" onClick={() => { status(''); show(true); }}>
      {pilot ? 'Pilot · Report or exit' : 'Private pilot'}
    </button>
    <Dialog open={open} onOpenChange={show}><DialogContent className="app-dialog pilot-tools">
      <DialogHeader className=""><DialogTitle className="">Private pilot</DialogTitle><DialogDescription className="">
        {pilot ? 'You’re using separate test records. Exiting keeps them here for next time.' :
          'Test with separate records. Both modes share browser space. Export your regular backup and close other tabs first. The pilot opens by default here until you exit it.'}
      </DialogDescription></DialogHeader>
      {pilot ? <>
        <label>What went wrong?<textarea rows={3} maxLength={1000} value={note} onChange={event => edit(event.target.value)} placeholder="What did you tap? What happened?"/></label>
        <p className="small-note">Includes this screen and time. No workout data is attached. Copy the report and send it yourself. Notes clear on reload.</p>
        <button className="btn full" type="button" disabled={!note.trim()} onClick={async () => {
          try { await navigator.clipboard.writeText(report); status('Report copied. Nothing sent.'); }
          catch { status('Copy unavailable. Select your note above and copy it manually.'); }
        }}>Copy report</button>
        <button className="btn secondary full" type="button" disabled={busy} onClick={() => void change()}>Exit pilot</button>
      </> : <>
        {!exists && <button className="btn full" type="button" disabled={busy} onClick={() => void change(true)}>Test a copy of my data</button>}
        <button className="btn secondary full" type="button" disabled={busy} onClick={() => void change()}>{exists ? 'Resume pilot' : 'Start empty pilot'}</button>
        <p className="small-note">Copies include all saved data and use additional space on this device. Pilot workouts never merge into regular history.</p>
      </>}
      {message && <p role="status">{message}</p>}
    </DialogContent></Dialog>
  </>;
}
