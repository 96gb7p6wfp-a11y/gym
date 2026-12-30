import { useRef, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { requestLocalSync } from './storage';
import { previewLifts, exportLifts, type LiftPreview } from './lift-transfer';
import type { ReportSession } from './weekly-report';
import type { PerformanceData } from './performance-data';

export type SaveLiftHistory = (change: { action: 'history-import'; sessions: ReportSession[] } | { action: 'undo-history-import'; token: string }) => Promise<string | undefined>;

function readHistory() {
  const { sessions } = requestLocalSync('/api/tracker');
  return (sessions as { session: ReportSession }[]).map(entry => entry.session);
}

export function LiftImport({ onSave, disabled }: { onSave: SaveLiftHistory; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{ text: string; name: string }>();
  const [basis, setBasis] = useState<'each' | 'pair' | 'unknown'>('unknown');
  const [preview, setPreview] = useState<LiftPreview>();
  const [undo, setUndo] = useState<string>();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const [unit, setUnit] = useState<'' | 'kg' | 'lb'>('');
  async function run(work: () => void | Promise<void>) {
    if (running.current || disabled) return;
    running.current = true;
    setBusy(true); setError(''); setSuccess('');
    try { await work(); }
    catch (e) { setError((e as Error).message); }
    finally { running.current = false; setBusy(false); }
  }
  const blocked = disabled || busy;
  const count = preview?.sessions.length ?? 0;
  return <details className="data-settings__transfer lift-transfer">
    <summary>Import lifts from Strong or Hevy</summary>
    <p>Choose an unzipped CSV. Only working sets are added. Warm-ups, timers, notes and supersets stay in the original file. Times use this device’s time zone.</p>
    <button className="btn btn-secondary" type="button" disabled={blocked} onClick={() => input.current?.click()}><Upload size={16}/> Choose lifting CSV</button>
    <input type="file" accept=".csv,text/csv" ref={input} hidden disabled={blocked} aria-label="Strong or Hevy CSV" onChange={event => {
      const picked = event.target.files?.[0]; event.target.value = '';
      if (!picked) return;
      void run(async () => {
        setPreview(undefined); setFile(undefined); setUnit(''); setBasis('unknown');
        if (picked.size > 5 * 1024 * 1024) throw new Error('Choose a CSV under 5 MB.');
        const text = await picked.text();
        if (text.includes('\uFFFD')) throw new Error('Save the file as UTF-8 CSV and try again.');
        setFile({ text, name: picked.name });
        const labeled = !text.split(/[\r\n]/, 1)[0].split(/[;,]/).some(key => /^weight$/i.test(key.replace(/[ "]/g, '')));
        if (labeled) setPreview(previewLifts(text, readHistory()));
      });
    }}/>
    {file && <p>{file.name}</p>}
    {file && (!preview || preview.needsUnit) && <label>Weight in this file
      <select value={unit} disabled={blocked} onChange={event => {
        const next = event.target.value as 'kg' | 'lb';
        setUnit(next);
        void run(() => { setPreview(undefined); setPreview(previewLifts(file.text, readHistory(), next, basis)); });
      }}>
        <option value="" disabled>Choose units to preview</option>
        <option value="kg">Kilograms (kg)</option><option value="lb">Pounds (lb)</option>
      </select>
    </label>}
    {preview && <section aria-label="Lifting import preview" className="data-settings__preview">
      <h4>{preview.source} · {count} new workout{count === 1 ? '' : 's'}</h4>
      <p>{preview.unit === 'lb' ? 'Pounds converted to kg.' : 'Kilograms.'} RPE converts to reps in reserve (10 − RPE).</p>
      {file && preview.sessions.some(session => session.exercises.some(ex => ex.exerciseId && /dumbbell/i.test(ex.name))) &&
        <label>Matched dumbbell weights in this file
          <select value={basis} disabled={blocked} onChange={event => {
            const choice = event.target.value as typeof basis;
            setBasis(choice);
            void run(() => { setPreview(undefined); setPreview(previewLifts(file.text, readHistory(), preview.unit, choice)); });
          }}>
            <option value="unknown">Unknown or mixed</option>
            <option value="each">Per hand</option>
            <option value="pair">Pair totals</option>
          </select>
          <small>{basis === 'unknown' ? 'Kept separate from per-hand history. Use this for mixed files.'
            : basis === 'pair' ? 'Each matched dumbbell weight is halved to get kg per hand. Check every set below.'
            : 'Every matched dumbbell weight is already per hand. Check every set below.'}</small>
        </label>}
      <p>{preview.duplicates} workout{preview.duplicates === 1 ? '' : 's'} already saved at the same time · {preview.skipped} non-working row{preview.skipped === 1 ? '' : 's'} skipped</p>
      {count > 0 && <>
        <details open><summary>Exercise matches ({preview.mapping.size})</summary>
          <ul>{[...preview.mapping].map(([name, match]) => <li key={name}>{name} → {match}</li>)}</ul>
        </details>
        <details><summary>Review every set</summary>
          <div className="lift-preview-scroll">{preview.sessions.map(session => <div key={session.id}>
            <strong>{session.date} · {session.name}</strong>
            {session.exercises.map(ex => <p key={ex.key}>{ex.name}{ex.loadBasis && ' · per hand'} · {ex.logs.map(log => (log.kg ? log.kg + ' kg × ' : '') + log.reps + ' reps' + (log.rir == null ? '' : ' @ ' + log.rir + ' RIR')).join(' / ')}</p>)}
          </div>)}</div>
        </details>
        <p>Check weights and per-side conventions. Matched lifts can inform future recommendations. Your existing records and plan stay in place.</p>
        <button type="button" disabled={blocked} className="btn btn-primary" onClick={() => void run(async () => {
          const token = await onSave({ action: 'history-import', sessions: preview.sessions });
          setUndo(token); setPreview(undefined); setFile(undefined);
          setSuccess('Added ' + count + ' workout' + (count === 1 ? '' : 's') + '. Undo is available here until you leave, edit a log or import again.');
        })}>Add {count} workout{count === 1 ? '' : 's'}</button>
      </>}
      <button type="button" disabled={blocked} className="text-button" onClick={() => { setPreview(undefined); setFile(undefined); }}>Cancel preview</button>
    </section>}
    {error && <p role="alert" className="backup-error">{error}</p>}
    {success && <p role="status">{success}</p>}
    {undo && <button className="text-button" type="button" disabled={blocked} onClick={() => void run(async () => {
      await onSave({ action: 'undo-history-import', token: undo });
      setUndo(undefined); setPreview(undefined); setFile(undefined); setSuccess('Import undone. Previous history preserved.');
    })}>Undo last lifting import</button>}
  </details>;
}

export function LiftExport({ onExport, disabled }: { onExport: (work: () => void) => void; disabled?: boolean }) {
  const [from, setFrom] = useState('');
  const [through, setThrough] = useState('');
  return <details className="data-settings__transfer lift-transfer">
    <summary>Export sets and sport tests as CSV</summary>
    <p>Includes workout names, equipment, sets, effort, unfinished rows, jumps and sprints. Excludes personal notes, meals and check-ins. Leave dates empty for all time. Use JSON for restore.</p>
    <div className="lift-dates"><label>From<input type="date" value={from} onChange={e => setFrom(e.target.value)}/></label>
      <label>Through<input type="date" value={through} onChange={e => setThrough(e.target.value)}/></label></div>
    <button type="button" className="btn btn-secondary" disabled={disabled} onClick={() => onExport(() => {
      const csv = exportLifts(readHistory(), requestLocalSync('/api/performance') as unknown as PerformanceData, from, through);
      const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url; link.download = 'setline-sets-' + (from || 'start') + '-to-' + (through || 'latest') + '.csv';
      document.body.append(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
    })}><Download size={16}/> Download CSV</button>
  </details>;
}
