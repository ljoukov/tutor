import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
test('problem time stays exact after late cross-day updates, retries, legacy allocation and signed account changes', {
  skip: !emulator && 'Start a local Firestore emulator.', timeout: 90_000
}, async t => {
  assert.match(emulator,/^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
  process.env.GCP_PROJECT_ID = 'demo-bio-problem-time';
  process.env.FIRESTORE_DATABASE_ID = 'tutor';
  const vite = await createServer({mode:'test', logLevel:'error', server:{middlewareMode:true,hmr:false}});
  t.after(() => vite.close());
  const store = await vite.ssrLoadModule('/src/lib/server/activity-store.ts');
  const timer = await vite.ssrLoadModule('/src/lib/server/problem-time-store.ts');
  const { sumProblemDays } = await vite.ssrLoadModule('/src/lib/activity/problem-time.ts');
  const {getFirestore,learnerDocument} = await vite.ssrLoadModule('/src/lib/server/firestore.ts');
  const api = await vite.ssrLoadModule('/src/routes/api/activity/problem/+server.ts');
  const user = { id:randomUUID(),name:'Isolated test',email:'timer@example.test' };
  const other = {...user,id:randomUUID()};
  const base = Date.parse('2026-05-01T23:59:48Z')/1000;
  const day = Math.floor(base/86_400);
  const days = [day,day+1];
  const problem = 'longest-run';
  const written = 'written:foundation-run-trace';
  const slice = (start,end,mode='reading',resource=problem) => ({id:randomUUID(),from:(base+start)*1000,to:(base+end)*1000,localDate:new Date((base+start)*1000).toISOString().slice(0,10),offsetMinutes:0,mode,resource});
  const save = (...slices) => store.writeActivity(user,{slices,events:[]});
  const read = (q=problem) => timer.readProblemTime(user.id,q,days);
  assert.deepEqual((await read()).days,[]);
  const mid = slice(12,20);
  await Promise.all([save(mid,slice(620,630,'editing')),save(slice(0,8)),save(mid)]);
  const result = await read();
  assert.deepEqual(sumProblemDays(result.days),{engagedSeconds:26,sessions:2,interruptions:1,interruptionSeconds:4});
  assert.deepEqual(result.detail,[{day,present:[[base,base+8]],engaged:[[base,base+8]]},{day:day+1,present:[[base+12,base+20],[base+620,base+630]],engaged:[[base+12,base+20],[base+620,base+630]]}]);
  // A late idle observation joins the time on each side of midnight without adding engaged time.
  await save(slice(8,12,'idle'));
  assert.deepEqual(sumProblemDays((await read()).days),{engagedSeconds:26,sessions:2,interruptions:0,interruptionSeconds:0});
  // Later cross-device evidence moves four previously engaged seconds to a different question.
  await save(slice(2,6,'editing',written));
  assert.deepEqual(sumProblemDays((await read()).days),{engagedSeconds:22,sessions:2,interruptions:1,interruptionSeconds:4});
  assert.deepEqual(sumProblemDays((await read(written)).days),{engagedSeconds:4,sessions:1,interruptions:0,interruptionSeconds:0});
  // Open-ended absence contributes neither a session nor interruption seconds.
  await save(slice(635,660,'away'),slice(660,670,'break'));
  assert.equal(sumProblemDays((await read()).days).interruptionSeconds,4);
  // Recovery for installations with attributed UTC buckets from before the timing view.
  const ref = learnerDocument(getFirestore(),user.id).collection('problemTimes').doc(problem);
  await Promise.all([ref.delete(), ...days.map(d => ref.collection('days').doc(String(d)).delete())]);
  const recovered = await read();
  assert.deepEqual(sumProblemDays(recovered.days),{engagedSeconds:22,sessions:2,interruptions:1,interruptionSeconds:4});
  assert.deepEqual(recovered.detail[0].present,[[base,base+2],[base+6,base+12]]);
  const get = (signed,query,account=signed?.id) => {
    const url = new URL('https://bio.test/api/activity/problem?'+query);
    return api.GET({locals:{user:signed},url,request:new Request(url,{headers:{'x-bio-progress-account':account??''}})});
  };
  assert.equal((await get(null,'questionId=longest-run')).status,401);
  assert.equal((await get(user,'questionId=longest-run',other.id)).status,409);
  assert.equal((await get(user,'questionId=invalid')).status,404);
  assert.equal((await get(user,'questionId=longest-run&day=not-a-date')).status,400);
  assert.equal((await get(user,'questionId=longest-run'+('&day=5'.repeat(9)))).status,400);
  const otherValue=await (await get(other,'questionId=longest-run&day='+day)).json();
  assert.deepEqual(otherValue,{days:[],detail:[{day,present:[],engaged:[]}]});
  const output=await get(user,'questionId=written%3Afoundation-run-trace&day='+day);
  assert.equal(output.status,200); assert.match(output.headers.get('cache-control'),/no-store/);
  assert.equal((await output.json()).days[0].engagedSeconds,4);
});
