import { createHash } from 'node:crypto';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const root = resolve(process.argv[2] ?? '/workspace/setline-release-hygiene');
const {performanceFixture} = await import(pathToFileURL(resolve(root,'tests/v16-performance-fixture.ts')));
const stamp = '2026-11-17T10:00:00Z';
let serial;
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
crypto.randomUUID = () => {
  const d = hash('rc-workout-fixture-v1:' + serial++);
  return [d.slice(0,8),d.slice(8,12), '4'+d.slice(13,16), '8'+d.slice(17,20),d.slice(20,32)].join('-');
};
Date.now = () => Date.parse(stamp);
const manifests = [];
for (const workouts of [40,500,1000]) {
  serial = 0;
  const {state} = performanceFixture(workouts * 20, new Date(stamp)); // JS implementation sizes the array to completedSets / 20
  state.profile.appearance = 'light';
  state.profile.timerSoundEnabled = false;
  const history = state.sessions.filter(({session}) => session.status === 'completed');
  if (history.length !== workouts || new Set(history.map(r => r.session.id)).size !== workouts) throw Error('History count mismatch');
  const done = history.flatMap(r => r.session.exercises.flatMap(e=>e.logs)).filter(l=>l.done).length;
  if (done!== workouts * 20) throw Error('Completed set count mismatch');
  const raw = JSON.stringify(state);
  const dirFixtures = resolve(dir, 'fixtures');
  await mkdir(dirFixtures, {recursive:true});
  await writeFile(resolve(dirFixtures,workouts+'.json'),raw);
  manifests.push({workouts,completedSets:done,activeWorkout:state.sessions[0].session.id,activePendingSets:20,sha256:hash(raw),utf8Bytes:Buffer.byteLength(raw),chars:raw.length});
}
await writeFile(resolve(dir,'fixtures/manifest.json'),JSON.stringify(manifests,null,2)+'\n');
console.log(manifests);
