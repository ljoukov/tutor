import { isRoundCheck, roundTopics, type RoundTechnique } from '#lib/curriculum/round-one/index.js';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
import { questions, type Track } from '#lib/curriculum/index.js';
import { reservedExercise, reservedYears } from '#lib/papers/reserve.js';
import { submissionCases } from '#lib/python/submission-cases.js';
import type { WrittenResult } from './text-completion.js';
import type { PracticeAttempt, ProgressMap } from './model.js';

const day = 86_400_000;
const cases = new Map(questions.map(question => [question.id, submissionCases(question).length]));
const checksByTechnique = new Map(roundTopics.flatMap(topic => topic.techniques.map(item => [item.id, item.checks] as const)));

// Variant names can differ even when the representation and constraints are identical.
const variants = [
	['bead-rings', 'display-bracelets'],
	['bank-shared-hex-edges', 'bank-hex-gate-latches', 'hex-edge-rounds'],
	['counter-queue', 'bank-return-desk'],
	['cut-and-deal', 'ring-draft', 'rotating-alphabet'],
	['shape-cavities', 'bank-pond-drainage'],
	['tree-rotors', 'bank-signal-tree'],
	['fewest-corridors', 'next-room-layer', 'night-bus', 'nearest-marked-station', 'bank-shortest-corridor-counts'],
	['bank-three-state-strip', 'tri-state-panel'],
	['first-parking-list', 'parking-preference-rank', 'studio-bookings'],
	['bank-courtyard-bells', 'bell-events'],
	['ring-lights', 'bank-circular-dial-repair'],
	['booked-slots', 'bank-covered-length'],
	['seven-window', 'bank-count-front-desk-ledger']
];
const context = (id: string) => adaptiveExercise(id)?.context ?? id;
const families = new Map(variants.flatMap(group => group.map(id => [context(id), group[0]] as const)));
export function problemFamily(id: string) {
	return families.get(context(id)) ?? context(id);
}

export interface RoundEvidence {
	id: string;
	attemptId: string;
	at: string;
	kind: 'step' | 'practice' | 'check' | 'transfer' | 'attempt';
	assistance?: 'none' | 'used';
}

export interface TechniqueProgress {
	id: string;
	title: string;
	stage: 'unstarted' | 'practised' | 'solo' | 'transfer';
	attempted: boolean;
	reviewDue: boolean;
	nextCheck?: string;
	written?: WrittenResult;
	evidence: RoundEvidence[];
}

export interface TopicProgress {
	id: string;
	title: string;
	track: Track;
	/** Cumulative counts. Every transfer is also a solo success and practice. */
	practised: number;
	solo: number;
	transfer: number;
	attempted: boolean;
	techniques: TechniqueProgress[];
}

function valid(attempt: PracticeAttempt, id: string, at: number) {
	return attempt.questionId === id && Date.parse(attempt.recordedAt) <= at;
}

// Use the same evidence for topic credit and for raising the recommendation level.
// Older summaries can establish a single visit, but several visits without a
// first receipt cannot establish that help or a previous attempt came later.
export function checkHistory(progress: ProgressMap, now: Date) {
	const seen = new Map<string, number>();
	const independent = new Set<string>();
	const at = now.getTime();
	for (const [id, record] of Object.entries(progress)) {
		const first = record.firstAttempt ?? record.firstSolved ?? record.best;
		if (!valid(first, id, at)) continue;
		const family = problemFamily(id);
		seen.set(family, Math.min(seen.get(family) ?? Infinity, Date.parse(first.recordedAt)));
	}
	for (const [id, record] of Object.entries(progress)) {
		const first = record.firstSolved;
		if (!record.solved || !isRoundCheck(id) || !first?.passed || !valid(first, id, at) ||
			first.assessment?.assistance !== 'none' || first.passedCases !== first.totalCases ||
			cases.get(id) !== first.totalCases) continue;
		const origin = record.firstAttempt ?? (record.attempts === 1 ? first : undefined);
		if (!origin || !valid(origin, id, at) || origin.assessment?.assistance !== 'none' ||
			seen.get(problemFamily(id)) !== Date.parse(origin.recordedAt)) continue;
		if (origin.attemptId !== first.attemptId && (!first.checkSession || origin.checkSession !== first.checkSession)) continue;
		independent.add(id);
	}
	return { seen, independent };
}

function evidenceFor(technique: RoundTechnique, progress: ProgressMap, at: number,
	{ seen, independent }: ReturnType<typeof checkHistory>, written?: WrittenResult): TechniqueProgress {
	const evidence: RoundEvidence[] = [];
	let failedAt = 0;
	for (const id of [...technique.practice, ...technique.steps]) {
		const record = progress[id];
		if (!record) continue;
		const first = record.firstSolved;
		const attempt = first ?? (record.best.passed ? record.best : record.latest);
		if (!valid(attempt, id, at)) continue;
		const assistance = attempt.assessment?.assistance;
		const passed = record.solved && attempt.passed;
		const origin = record.firstAttempt;
		const started = Date.parse((origin ?? attempt).recordedAt);
		const fresh = seen.get(problemFamily(id)) === started;
		const checked = technique.checks.includes(id) && independent.has(id);
		const failed = record.lastFailedCheck ?? record.latest;
		if (technique.checks.includes(id) && fresh && !failed.passed && valid(failed, id, at) &&
			failed.assessment?.assistance === 'none' && (!passed || failed.recordedAt < attempt.recordedAt)) {
			failedAt = Math.max(failedAt, Date.parse(failed.recordedAt));
		}
		evidence.push({
			id, attemptId: attempt.attemptId, at: attempt.recordedAt,
			kind: !passed ? 'attempt' : technique.steps.includes(id) ? 'step' : checked ? 'check' : 'practice',
			...(assistance && { assistance })
		});
	}
	evidence.sort((a,b) => Date.parse(a.at) - Date.parse(b.at) || a.id.localeCompare(b.id));
	const checks = evidence.filter(item => item.kind === 'check');
	for (const item of checks) {
		if (checks.some(previous => Date.parse(item.at) - Date.parse(previous.at) >= day &&
			problemFamily(previous.id) !== problemFamily(item.id))) item.kind = 'transfer';
	}
	const latest = checks.at(-1);
	const reviewDue = !!latest && (failedAt > Date.parse(latest.at) || at - Date.parse(latest.at) >= 7 * day);
	const stage = checks.some(item => item.kind === 'transfer') ? 'transfer' : latest ? 'solo'
		: written?.verdict === 'correct' || evidence.some(item => item.kind === 'practice') ? 'practised' : 'unstarted';
	return { id: technique.id, title: technique.title, stage, attempted: !!written || evidence.length > 0, ...(written && { written }),
		reviewDue, evidence };
}

// Use the same rating band when choosing a variant and when comparing topics.
// Only independent work in this topic can open the largest jumps.
function checkPace(topics: TopicProgress[]) {
	const levels = topics.map(topic => Math.max(0, ...topic.techniques.flatMap(item => item.evidence
		.filter(entry => entry.kind === 'check' || entry.kind === 'transfer')
		.map(entry => codingDifficultyRating(entry.id)?.score ?? 0))));
	const baseline = Math.max(900, Math.min(1300, Math.max(...levels) - 200));
	return { baseline, targets: levels.map(level => Math.min(2000, Math.max(baseline, level + 100))) };
}

function nearestCheck(item: TechniqueProgress, target: number, at: number, seen: ReadonlyMap<string, number>,
	reserved: ReadonlySet<number>) {
	const first = item.evidence.find(entry => entry.kind === 'check');
	if (first && (at - Date.parse(first.at) < day || (item.stage === 'transfer' && !item.reviewDue))) return;
	const eligible = (checksByTechnique.get(item.id) ?? []).flatMap(id => {
		if (seen.has(problemFamily(id)) || reservedExercise(id, reserved) || !cases.has(id)) return [];
		const score = codingDifficultyRating(id)?.score;
		if (!score || score > target + 100) return [];
		return [{ id, score, distance: Math.abs(score - target) }];
	});
	return eligible.sort((a, b) => a.distance - b.distance || a.score - b.score)[0]?.id;
}

export function roundProgress(progress: ProgressMap, now: Date, opened: readonly number[] = [],
	writing: readonly WrittenResult[] = []) {
	const history = checkHistory(progress, now);
	const writtenByTechnique = new Map<string, WrittenResult>();
	for (const answer of writing) {
		if (!(Date.parse(answer.at) <= now.getTime())) continue;
		for (const id of answer.ids) {
			const prior = writtenByTechnique.get(id);
			if (!prior || (prior.verdict !== 'correct' && answer.verdict === 'correct') ||
				(prior.verdict === answer.verdict && prior.at < answer.at)) writtenByTechnique.set(id, answer);
		}
	}
	const reserved = reservedYears(progress, opened);
	const topics: TopicProgress[] = roundTopics.map(({ id, title, track, techniques: definitions }) => {
		const techniques = definitions.map(item => evidenceFor(item, progress, now.getTime(), history, writtenByTechnique.get(item.id)));
		return {
			id, title, track, techniques,
			attempted: techniques.some(item => item.attempted),
			practised: techniques.filter(item => item.stage !== 'unstarted').length,
			solo: techniques.filter(item => item.stage === 'solo' || item.stage === 'transfer').length,
			transfer: techniques.filter(item => item.stage === 'transfer').length
		};
	});
	const { targets } = checkPace(topics);
	for (const [index, topic] of topics.entries()) {
		for (const item of topic.techniques) {
			const next = nearestCheck(item, targets[index], now.getTime(), history.seen, reserved);
			if (next) item.nextCheck = next;
		}
	}
	return { topics };
}

// This route is deliberately independent of the short list shown on Home.
// Even a technique with only one suitable problem can be tested before guided practice.
export function mixedCheck(topics: TopicProgress[], progress: ProgressMap) {
	const { baseline, targets } = checkPace(topics);
	const started = new Set(topics.filter(topic => topic.practised).map(topic => topic.id));
	const candidates = topics.flatMap((topic, index) => {
		const definition = roundTopics.find(entry => entry.id === topic.id);
		if (!definition) return [];
		const target = targets[index];
		return topic.techniques.flatMap(item => {
			const id = item.nextCheck;
			if (!id || progress[id]) return [];
			const score = codingDifficultyRating(id)?.score;
			if (!score || score > target + 100) return [];
			const prior = item.stage === 'solo' || item.stage === 'transfer';
			const early = !topic.attempted && definition.prerequisites.some(key => !started.has(key));
			// A low review is still useful if there is no check near the learner's level.
			const below = score < Math.max(baseline, target - 100);
			const check = {
				id, priority: item.reviewDue ? 0 : prior ? 1 : item.stage === 'practised' ? 2 : early ? 4 : 3,
				frequency: definition.recent, distance: Math.abs(score - target),
				href: '/practice/' + encodeURIComponent(id) + '?mode=' + (prior ? 'transfer' : 'check')
			};
			return [{ below, score, check }];
		});
	});
	return candidates.sort((a, b) => Number(a.below) - Number(b.below) ||
		a.check.priority - b.check.priority || a.check.distance - b.check.distance ||
		b.score - a.score || b.check.frequency - a.check.frequency)[0]?.check;
}
