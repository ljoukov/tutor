import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createServer } from 'vite';

let app, addAttempt, findQuestion, submissionCases, roundTopics, progressOverview, roundProgress, mixedCheck, reasoning, written;
const day = 86_400_000;
const start = Date.parse('2027-01-02T23:59:00Z');
before(async () => {
	app = await createServer({mode:'test',logLevel:'error',server:{middlewareMode:true,ws:false}});
	const load = name => app.ssrLoadModule('/src/lib/' + name + '.ts');
	({addAttempt} = await load('progress/model'));
	({findQuestion} = await load('curriculum/index'));
	({submissionCases} = await load('python/submission-cases'));
	({roundTopics} = await load('curriculum/round-one/index'));
	({progressOverview} = await load('progress/overview'));
	({roundProgress,mixedCheck} = await load('progress/round-one'));
	({reasoning} = await load('curriculum/round-one/reasoning.server'));
	({default:written} = await app.ssrLoadModule('/src/lib/curriculum/round-one/written.json'));
});
after(() => app.close());

function solve(id, at = start, options = {}) {
	const n = submissionCases(findQuestion(id)).length;
	return {questionId:id, attemptId:id + at, recordedAt:new Date(at).toISOString(), passed:true, totalCases:n,
		passedCases:n, assessment:{mode:'check', assistance:'none'}, checkSession:id + '-visit', ...options};
}
function replay(...items) {
	const p = {};
	for (const item of items) p[item.questionId] = addAttempt(p[item.questionId], item);
	return p;
}
function action(id, results, now = start + 2 * day) {
	return roundProgress(results, new Date(now)).topics.flatMap(t => t.techniques).find(item => item.id === id);
}

test('every technique has direct practice or a dedicated written task, including each of the 155 written parts', () => {
	const methods = roundTopics.flatMap(t => t.techniques);
	assert.equal(Object.keys(written).length,155);
	for (const [key, ids] of Object.entries(written)) {
		for (const id of ids) assert.ok(methods.find(item => item.id === id)?.parts.includes(key), key + ' → ' + id);
	}
	const prompts = new Set([...Object.values(written).flat(), ...reasoning.map(row => row.technique)]);
	for (const item of methods) assert.ok(item.practice.length || prompts.has(item.id), item.id);
	assert.equal(reasoning.length, 11);
});

test('a marked written outcome gives practice for its own action, never coding, independence or duplicate credit', () => {
	const answer = { id:'reason-route-log', title:'Route log', at:new Date(start).toISOString(), ids:['3.02b'], verdict:'correct' };
	const overview = rows => progressOverview({}, new Date(start), [], rows);
	assert.equal(overview([answer]).solved,0);
	assert.deepEqual(overview([answer,answer]).techniques, {practised:1,solo:0,transfer:0});
	assert.equal(overview([{...answer,verdict:'partial'}]).techniques.practised,0);
	assert.equal(overview([{...answer,verdict:'unmarked'}]).covered,0);
});

test('a different family and a full day are required even across midnight, offline and duplicate receipts', () => {
	const check = solve('gaps-between-readings');
	const other = at => solve('last-two-digits',at);
	assert.equal(action('1.07b', replay(check,other(start+60000))).stage,'solo');
	assert.equal(action('1.07b', replay(check,other(start+day-1))).stage,'solo');
	const result = replay(other(start+day),check,check);
	assert.equal(action('1.07b', result).stage,'transfer');
	assert.equal(action('1.07b', result).evidence.length,2);
	assert.equal(action('1.07b', result, start+8*day).reviewDue,true);
	assert.equal(action('3.02a', replay(solve('nearest-marked-station'),solve('fewest-corridors',start+day))).stage,'solo');
	assert.equal(action('3.02a', replay(solve('nearest-marked-station',start+day),solve('next-room-layer'))).stage,'practised');
});

test('assistance, unknown history, superseded suites and a guided first pass cannot earn independent credit', () => {
	const id='gaps-between-readings';
	for(const first of [solve(id,start,{assessment:undefined}),solve(id,start,{assessment:{mode:'check',assistance:'used'}}),
		solve(id,start,{passedCases:1,totalCases:1})]){
		assert.equal(action('1.07b',replay(first,solve(id,start+day))).stage,'practised');
	}
	const failed = solve(id,start,{passed:false,passedCases:1,checkSession:'different'});
	assert.equal(action('1.07b',replay(solve(id,start+day),failed)).stage,'practised');
	assert.equal(action('1.07b',replay(solve(id))).stage,'solo');
});

test('a later independent failure asks for review without erasing success, even after a guided retry', () => {
	const failure = solve('bank-first-breach',start+day,{passed:false,passedCases:0});
	const progress = replay(solve('vote-cards'), failure, {...failure,attemptId:'retry',recordedAt:new Date(start+day+5000).toISOString(),assessment:undefined});
	const result = action('1.01a',progress);
	assert.equal(result.reviewDue,true);
	assert.equal(result.stage,'solo');
});

test('a new mixed check can use an eligible technique before any guided solve', () => {
	const {topics}=roundProgress({},new Date(start));
	const check=mixedCheck(topics,{});
	assert.ok(check.href.endsWith('?mode=check'));
	assert.ok(!check.href.includes('topic'));
	assert.ok(topics.some(t=>t.techniques.some(item=>item.nextCheck === check.id)));
});

test('an old award for crossing midnight stays earned without giving a modern transfer', () => {
	const date=Date.parse('2026-12-05T23:59:00Z');
	const old = replay(solve('fewest-corridors',date,{checkSession:undefined}),solve('bag-of-letters-route',date+120000,
		{checkSession:undefined,assessment:{mode:'transfer',assistance:'none'}}));
	const result=progressOverview(old,new Date(start));
	assert.equal(result.achievements.find(a=>a.id==='transfer').earned,true);
	assert.equal(result.transfer,0);
});
