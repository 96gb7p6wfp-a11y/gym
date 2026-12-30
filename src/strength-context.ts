import { exercisePerformanceIdentity, normalizeEquipmentLabel, type PerformanceExerciseReference } from './exercise-identity.ts';
import { needsMachineLabel } from './exercise-library.ts';
import type { ReportSession } from './weekly-report.ts';

type Lift = ReportSession['exercises'][number];
export type StrengthSample = { exercise: Lift; date: string; reduced?: boolean };
const days = (earlier:string,later:string) => (Date.parse(later) - Date.parse(earlier)) / 86400000;

// No estimated max or inferred RIR. Compare the same ordinal, on distinct
// days, at equal reserve and either equal reps or equal external load.
export function firstSetTrend(history: readonly StrengthSample[], date:string) {
  const samples = new Map<string,{date:string;kg:number;reps:number;rir:number;target:string;reduced:boolean}>();
  for (const {exercise, date:day, reduced} of history) {
    if (days(day,date) > 84 || day > date) continue;
    samples.delete(day);
    if (exercise.mode !== 'weight' || exercise.quantityUnit || exercise.measurement || exercise.preparationOnly ||
      exercise.painReview || exercise.stoppedForPain || /assisted/i.test(exercise.name)) continue;
    const set = exercise.logs.find((row,i)=>(row.originalSetIndex ?? i) === 0);
    if (!set?.done || set.skipped || set.formBreak || !set.kg || !set.reps || set.rir == null) continue;
    samples.set(day,{date:day,kg:set.kg,reps:set.reps,rir:set.rir,target:exercise.target,reduced:!!reduced});
  }
  const rows = [...samples.values()];
  const last = rows.at(-1);
  if (!last || rows.length < 2 || last.date !== history.at(-1)?.date) return;
  const latest = history.at(-1)!.exercise;
  if (needsMachineLabel(latest)) return 'Label this machine to compare strength across visits.';
  const matches = rows.slice(0,-1).filter(row => last.rir === row.rir && (last.reps === row.reps || last.kg === row.kg));
  const recent = matches.at(-1);
  if (!recent) return;
  const unit = latest.loadBasis ? ' kg per hand' : ' kg';
  const delta = (row: typeof rows[number]) => {
    const load = Math.round((last.kg-row.kg)*1000)/1000;
    const diff = load || last.reps-row.reps;
    return (diff ? (diff>0 ? '+' : '') + diff + (load ? unit : Math.abs(diff)===1 ? ' rep' : ' reps') : 'unchanged') + ' vs ' + row.date;
  };
  const window = rows.slice(-3);
  const flat = window.length === 3 && days(window[0].date,last.date)>=14 && days(last.date,date)<=21 &&
    window.every((row,i)=>!row.reduced && row.kg===last.kg && row.reps===last.reps && row.rir===last.rir &&
      row.target===last.target && (!i || days(window[i-1].date,row.date)<=21)) &&
    history.slice(-3).every((row,i)=>row.date===window[i].date && row.exercise.logs.length >= row.exercise.sets &&
      row.exercise.sets===latest.sets && row.exercise.logs.length===latest.logs.length &&
      row.exercise.logs.every((log,index)=>{
        const previous=latest.logs[index];
        return log.done && !log.skipped && !log.formBreak && log.rir!=null &&
          (log.originalSetIndex ?? index)===(previous.originalSetIndex ?? index) &&
          log.kg===previous.kg && log.reps===previous.reps && log.rir===previous.rir;
      }));
  const earlier = matches[0];
  return 'Set 1 at ' + last.rir + ' RIR · ' + delta(recent) +
    (earlier !== recent && days(earlier.date,last.date)>=28 ? ' · ' + delta(earlier) : '') +
    (flat ? '. Possible plateau across three visits. Keep full rests and check recovery before adding sets.' : '');
}

// A label is an explicit choice each time. Never assume a different machine
// is identical because its model name or movement happens to match.
export function recentSetups(target: PerformanceExerciseReference, sessions: readonly ReportSession[], date:string) {
  const key = exercisePerformanceIdentity({...target,equipmentLabel:undefined});
  const found = new Map<string,string>();
  for (const s of sessions.filter(s=>s.status==='completed' && s.deletedAt==null && s.date<=date)
    .sort((a,b)=>b.date.localeCompare(a.date)||b.startedAt-a.startedAt)) {
    for (const ex of s.exercises) {
      const label=normalizeEquipmentLabel(ex.equipmentLabel);
      if (!label || found.has(label) || ex.preparationOnly || ex.stoppedForPain || !ex.logs.some(log=>log.done) ||
          exercisePerformanceIdentity({...ex,equipmentLabel:undefined})!==key) continue;
      found.set(label,ex.equipmentLabel!);
      if (found.size===4) return [...found.values()];
    }
  }
  return [...found.values()];
}
