import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

const emulator = process.env.FIRESTORE_EMULATOR_HOST;
const local = { skip: !emulator && 'Start a loopback Firestore emulator.', timeout: 30_000 };
const base = Date.parse('2026-12-27T14:00:00.000Z');
const time = n => new Date(base + n * 1000).toISOString();
const coding = 'bank-market-day';
const written = 'foundation-run-trace';
let app, db, learnerDocument, askTools, learnerAskScope;
before(async () => {
	if (!emulator) return;
	assert.match(emulator, /^(?:127\.0\.0\.1|localhost|\[::1\]):\d+$/);
	Object.assign(process.env, { GCP_PROJECT_ID:'demo-ask-trajectory', FIRESTORE_DATABASE_ID:'tutor',
		FIRESTORE_SERVICE_ACCOUNT_JSON:'', GCP_WORKLOAD_IDENTITY_POOL_ID:'' });
	app = await createServer({ mode:'test', logLevel:'error', server:{ middlewareMode:true, ws:false } });
	const load = path => app.ssrLoadModule('/src/lib/server/' + path + '.ts');
	const firestore = await load('firestore');
	db = firestore.getFirestore();
	learnerDocument = firestore.learnerDocument;
	({ askTools } = await load('ask-tools'));
	({ learnerAskScope } = await load('ask-evidence'));
});
after(async () => { await db?.terminate(); await app?.close(); });
const toolsFor = (uid, props = {}) => askTools({ action:'ask', questionId:'vote-cards',
	text:'Can we compare my earlier attempts?', ...props }, AbortSignal.timeout(20_000), uid);
const search = { query:'', kind:'all', offset:0 };
const page = { problemId:coding, offset:0 };
const submission = (questionId, at) => ({ attemptId:randomUUID(), questionId, recordedAt:time(at),
	passed:true, passedCases:8, totalCases:8 });

test('Ask discovers other saved work and reads historical snapshots or exchanges only when requested', local, async () => {
	const uid = randomUUID();
	const learner = learnerDocument(db, uid);
	const foreign = learnerDocument(db, randomUUID());
	const first = { ...submission(coding, 3), passed:false, passedCases:5 };
	const last = submission(coding, 7);
	const batch = db.batch();
	for (const attempt of [first,last]) batch.set(learner.collection('attempts').doc(attempt.attemptId), attempt);
	batch.set(learner.collection('questions').doc(coding), { solved:true, attempts:2, latest:last, firstSolved:last, best:last });
	batch.set(learner.collection('submissionCode').doc(last.attemptId), {text:'print("my submission")'});
	batch.set(learner.collection('pythonDrafts').doc(coding + ':practice'), { updatedAt:base + 5000,
		code:'draft ' + 'x'.repeat(18_000), historyJson:'PRIVATE HISTORY' });
	batch.set(learner.collection('problemTimes').doc(coding).collection('days').doc('1'), { day:1, engagedSeconds:120 });
	const edit = randomUUID();
	batch.set(learner.collection('activityEvents').doc(edit), { at:base, resource:'practice:' + coding,
		kind:'edit', inserted:3, operations:2, snapshot:{ text:'first edit', truncated:true } });
	batch.set(foreign.collection('activityEvents').doc(edit), { at:base, resource:coding, kind:'edit', snapshot:{ text:'FOREIGN' } });
	batch.set(learner.collection('activityEvents').doc(randomUUID()), { at:base + 2000, resource:coding,
		kind:'run', outcome:'runtime-error', cases:2, failedCases:1, runOutput:'PRIVATE DIAGNOSTIC', snapshot:{text:'first run'} });
	batch.set(learner.collection('activityEvents').doc(randomUUID()), { at:base + 3000, resource:coding,
		kind:'submit', outcome:'wrong-answer', attemptId:first.attemptId, runOutput:'PRIVATE CASE' });
	const thread = learnerAskScope(learner, 'exercise/' + coding).collection('threads').doc(randomUUID());
	batch.set(thread, { updatedAt:base + 4500 });
	const turn = { sequence:1, createdAt:base + 4000, status:'answered', request:{ text:'Why a loop?', code:'PRIVATE ATTACHMENT' },
		reply:'Look at the length.', reasoning:['PRIVATE REASONING'] };
	batch.set(thread.collection('turns').doc(randomUUID()), turn);
	batch.set(thread.collection('turns').doc(randomUUID()), { ...turn, sequence:2, notice:'closed' });
	batch.set(thread.collection('turns').doc(randomUUID()), { ...turn, sequence:3, status:'pending' });
	await batch.commit();
	const tools = toolsFor(uid);
	const index = await tools.list_my_work.execute({ ...search, query:'Market day' });
	assert.equal(index.status, 'ok');
	assert.deepEqual(index.problems.map(row => [row.id, row.solved, row.attempts, row.hasDraft]), [[coding,true,2,true]]);
	const log = await tools.get_my_trajectory.execute(page);
	assert.equal(log.activeSeconds,120);
	assert.match(log.activeSecondsScope,/includes work after acceptance/i);
	assert.deepEqual(log.recorded, { firstAt:time(0), lastAt:time(7), edits:1, runs:1, submissions:2, firstSuccessAt:time(7), exchanges:1 });
	assert.deepEqual(log.events.map(row => row.kind), ['edit','run','submission','ask','draft','submission']);
	assert.equal(log.events[1].passedCases,1);
	assert.equal(log.events[2].outcome,'wrong-answer');
	assert.equal(log.events[2].attemptId,first.attemptId);
	assert.equal(log.events.at(-1).outcome,'accepted');
	assert.doesNotMatch(JSON.stringify([index,log]), /PRIVATE|FOREIGN|first edit|first run|Why a loop|Look at|my submission/);
	const read = i => tools.read_my_revision.execute({ problemId:coding, revisionId:log.events[i].revisionId });
	const edited = await read(0), run = await read(1), exchange = await read(3), draft = await read(4);
	assert.equal(edited.work, 'first edit');
	assert.equal(edited.truncated,true);
	assert.equal(run.work, 'first run');
	assert.equal(exchange.question,'Why a loop?');
	assert.equal(exchange.reply,'Look at the length.');
	assert.equal(draft.truncated,true);
	assert.equal(draft.work.length,12_000);
	assert.doesNotMatch(JSON.stringify([edited,run,exchange,draft]), /PRIVATE|FOREIGN/);
	const id = log.events[0].revisionId;
	assert.equal((await tools.read_my_revision.execute({problemId:written,revisionId:id})).status,'not-found');
	assert.equal((await toolsFor(uid).read_my_revision.execute({problemId:coding,revisionId:id})).status,'not-found');
	const theirs = toolsFor('another-' + uid);
	assert.equal((await theirs.get_my_trajectory.execute(page)).status,'not-found');
	assert.equal((await theirs.read_my_revision.execute({problemId:coding,revisionId:id})).status,'not-found');
	assert.equal((await tools.read_my_attempt.execute({kind:'python',attemptId:last.attemptId})).work,'print("my submission")');
});

test('Ask includes unsubmitted drafts, pages older edits and preserves written privacy', local, async () => {
	const uid = randomUUID();
	const learner = learnerDocument(db,uid);
	const batch = db.batch();
	batch.set(learner.collection('pythonDrafts').doc(coding + ':practice'), { updatedAt:base,code:'unsent code' });
	for (let i = 1; i <= 21; i++) {
		batch.set(learner.collection('activityEvents').doc(randomUUID()), { resource:'written:' + written,
			at:base + i * 1000, kind:'answerEdit', snapshot:{text:'unsent answer ' + i} });
	}
	await batch.commit();
	const tools = toolsFor(uid);
	const index = await tools.list_my_work.execute(search);
	assert.deepEqual(index.problems.map(row => row.id),[written,coding]);
	assert.equal(index.problems[0].latestActivity,'answerEdit');
	const log = await tools.get_my_trajectory.execute(page);
	assert.deepEqual(log.events.map(row => row.kind),['draft']);
	assert.equal((await tools.read_my_revision.execute({problemId:coding,revisionId:log.events[0].revisionId})).work,'unsent code');
	const recent = await tools.get_my_trajectory.execute({problemId:written,offset:0});
	const older = await tools.get_my_trajectory.execute({problemId:written,offset:recent.nextOffset});
	assert.equal(older.nextOffset,null);
	await learner.collection('pythonDrafts').doc(coding + ':practice').update({code:'newer version'});
	assert.equal((await tools.read_my_revision.execute({problemId:coding,revisionId:log.events[0].revisionId})).status,'not-found');
	assert.deepEqual([...older.events,...recent.events].map(row => row.at), Array.from({length:21},(_, i) => time(i+1)));
	const answer = await tools.read_my_revision.execute({problemId:written, revisionId:older.events[0].revisionId});
	assert.equal(answer.work, 'unsent answer 1');
	assert.doesNotMatch(JSON.stringify([recent, older, index]), /unsent|mark scheme/i);
	assert.equal((await tools.get_my_trajectory.execute({problemId:'not-a-real-question',offset:0})).status,'not-found');
	assert.equal((await toolsFor(undefined).list_my_work.execute(search)).status,'unavailable');
	assert.equal((await toolsFor(uid,{action:'hint'}).get_my_trajectory.execute(page)).status,'unavailable');
});

test('a paper started between calls or during a read blocks all work, including cached results', local, async () => {
	const uid = randomUUID();
	const learner = learnerDocument(db, uid);
	const lock = learner.collection('paperStatus').doc('active');
	const start = () => lock.set({ id: randomUUID(), year:2026, deadline:Date.now()+60_000 });
	await learner.collection('pythonDrafts').doc(coding + ':practice').set({ code:'PRIVATE', updatedAt:base });
	const tools = toolsFor(uid);
	const log = await tools.get_my_trajectory.execute(page);
	const key = log.events[0].revisionId;
	await start();
	for (const [name,input] of [
		['list_my_work',search],['get_my_trajectory',page],['read_my_revision',{problemId:coding,revisionId:key}],
		['get_my_progress',{ids:[]}],['list_my_attempts',{kind:'python',cursor:null,problemId:null}],
		['read_my_attempt',{kind:'written',attemptId:randomUUID()}],['read_problems',{ids:[coding]}],
		['list_problems',search],['get_python_runner',{}]
	]) assert.deepEqual(await tools[name].execute(input), {status:'paper-active'},name);
	await lock.delete();
	const during = askTools({ action:'ask' }, AbortSignal.timeout(10_000), uid, undefined,
		{ protectedExercise:async () => { await start(); return false; } });
	assert.deepEqual(await during.get_my_trajectory.execute(page), {status:'paper-active'});
});

test('reserved papers cannot be read through attempts, snapshots or a spoofed current ID', local, async () => {
	const uid = randomUUID(), id = 'paper-2021-q1b';
	const learner = learnerDocument(db,uid);
	const attempt = { ...submission(id,1), answer:'PRIVATE', grade:{verdict:'correct'} };
	await learner.collection('textAttempts').doc(attempt.attemptId).set(attempt);
	await learner.collection('activityEvents').doc(randomUUID()).set({resource:'written:' + id, kind:'answerEdit',at:base,snapshot:{text:'PRIVATE'}});
	const tools = toolsFor(uid,{writtenId:id,questionId:undefined});
	assert.equal((await tools.list_my_work.execute(search)).status,'not-found');
	assert.equal((await tools.get_my_trajectory.execute({problemId:id,offset:0})).status,'reserved-paper');
	assert.equal((await tools.get_my_progress.execute({ids:[id]})).status,'reserved-paper');
	assert.equal((await tools.read_problems.execute({ids:[id]}))[0].status,'reserved-paper');
	assert.equal((await tools.list_my_attempts.execute({problemId:id,kind:'written',cursor:null})).status,'reserved-paper');
	assert.deepEqual((await tools.list_my_attempts.execute({problemId:null,kind:'written',cursor:null})).attempts,[]);
	assert.equal((await tools.read_my_attempt.execute({kind:'written',attemptId:attempt.attemptId})).status,'reserved-paper');
	assert.equal((await tools.read_my_attempt.execute({kind:'python',attemptId:'../../foreign'})).status,'not-found');
});

test('written submissions stay distinct from private grading material and one turn has a shared tool budget', local, async () => {
	const uid = randomUUID();
	const learner = learnerDocument(db,uid);
	const attempt = { questionId:written, attemptId:randomUUID(), recordedAt:time(1),
		answer:'student answer', grade:{verdict:'correct',feedback:'PRIVATE FEEDBACK'} };
	await learner.collection('textCompletions').doc(written).set(attempt);
	await learner.collection('textAttempts').doc(attempt.attemptId).set(attempt);
	const tools = toolsFor(uid);
	const index = await tools.list_my_work.execute({ ...search, kind:'written' });
	assert.equal(index.problems[0].solved,true);
	const page = { problemId:written, offset:0 };
	const timeline = await tools.get_my_trajectory.execute(page);
	assert.deepEqual(timeline.events.map(e => e.attemptId),[attempt.attemptId]);
	assert.doesNotMatch(JSON.stringify([timeline,index]), /student answer|PRIVATE/);
	const saved = await tools.read_my_attempt.execute({ kind:'written', attemptId:timeline.events[0].attemptId });
	assert.equal(saved.work,'student answer');
	assert.doesNotMatch(JSON.stringify(saved),/PRIVATE/);
	for (let i = 3; i < 12; i++) assert.equal((await tools.get_my_trajectory.execute(page)).status,'ok');
	assert.equal((await tools.list_my_work.execute(search)).status,'tool-limit');
});

test('long timelines retain the newest work even when UUID order disagrees with timestamps', local, async () => {
	const uid = randomUUID(), learner = learnerDocument(db,uid);
	const key = n => '00000000-0000-4000-8000-' + String(n).padStart(12,'0');
	// The newest IDs sort after the first 500 events and 120 attempts. Older
	// records run backwards, so simply taking the last page does not work either.
	const first = db.batch(), second = db.batch();
	for (let i = 1; i <= 507; i++) {
		const at = i === 507 ? 507 : 507 - i;
		(i <= 400 ? first : second).set(learner.collection('activityEvents').doc(key(i)), {
			resource: i % 2 ? coding : 'practice:' + coding, kind:'edit', at:base + at * 1000, snapshot:{text:'edit ' + at}
		});
	}
	for (let i = 1; i <= 126; i++) {
		const at = i === 126 ? 508 : 126 - i;
		second.set(learner.collection('attempts').doc(key(i)), { ...submission(coding, at),attemptId:key(i) });
	}
	await Promise.all([first.commit(),second.commit()]);
	const tools = toolsFor(uid);
	const log = await tools.get_my_trajectory.execute(page);
	assert.equal(log.status,'ok');
	assert.equal(log.partial,true);
	assert.equal(log.recorded.edits,500);
	assert.equal(log.recorded.submissions,120);
	assert.equal(log.recorded.firstAt,time(7));
	assert.equal(log.events.at(-1).attemptId,key(126));
	assert.equal(log.events.at(-1).at,time(508));
	assert.equal(log.events.at(-2).at,time(507));
	assert.equal(log.events.at(-3).at,time(506));
	const read = await tools.read_my_revision.execute({problemId:coding,revisionId:log.events.at(-2).revisionId});
	assert.equal(read.work,'edit 507');
});

test('concept search links earlier hierarchy work with a tree problem without revealing an untried exercise', local, async () => {
	const uid = randomUUID(), learner = learnerDocument(db, uid);
	const id = 'service-loads';
	const latest = submission(id,1);
	await learner.collection('questions').doc(id).set({solved:true,attempts:1,latest,best:latest,firstSolved:latest});
	const tools = toolsFor(uid,{questionId:'branch-sensors'});
	for (const query of ['tree','subtree','branches','hierarchy','nested lists','stack','service loads']) {
		const result = await tools.list_my_work.execute({ ...search,query });
		assert.deepEqual(result.problems.map(row => row.id),[id],query);
		assert.equal(result.problems[0].skill,'Recover dependency boundaries from a file');
	}
});

test('blind drafts stay out of other problems until assisted or solved, including their activity', local, async () => {
	for (const mode of ['check','transfer']) {
		const uid = randomUUID(), learner = learnerDocument(db, uid);
		const ref = learner.collection('pythonDrafts').doc(coding + ':' + mode);
		await ref.set({ assisted:false,updatedAt:base,code:'my unfinished check' });
		await learner.collection('activityEvents').doc(randomUUID()).set({ resource:coding, at:base,kind:'edit' });
		const other = toolsFor(uid);
		assert.equal((await other.list_my_work.execute(search)).status,'not-found');
		assert.equal((await other.get_my_trajectory.execute(page)).status,'not-found');
		const current = toolsFor(uid,{ questionId:coding });
		assert.equal((await current.get_my_trajectory.execute(page)).status,'ok');
		assert.equal((await current.list_my_work.execute(search)).problems[0].skill,undefined);
		if (mode === 'check') await ref.update({assisted:true});
		else {
			const latest = submission(coding,1);
			await learner.collection('questions').doc(coding).set({solved:true,attempts:1,latest,best:latest,firstSolved:latest});
		}
		const after = toolsFor(uid);
		assert.equal((await after.list_my_work.execute(search)).problems[0].id,coding);
		assert.equal((await after.get_my_trajectory.execute(page)).status,'ok');
	}
});
