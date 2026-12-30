import { roundTopics, type RoundTechnique } from '#lib/curriculum/round-one/index.js';
import { adaptiveExercise } from '#lib/curriculum/skills.js';
import { codingDifficultyRating } from '#lib/curriculum/difficulty.js';
import { questions, type Track } from '#lib/curriculum/index.js';
import { reservedExercise, reservedYears } from '#lib/papers/reserve.js';
import { submissionCases } from '#lib/python/submission-cases.js';
import type { WrittenResult } from './text-completion.js';
import type { PracticeAttempt, ProgressMap } from './model.js';

const day = 86_400_000;
const cases = new Map(questions.map(question => [question.id, submissionCases(question).length]));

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

function evidenceFor(technique: RoundTechnique, progress: ProgressMap, at: number,
	seen: Map<string, number>, reserved: ReadonlySet<number>, written?: WrittenResult): TechniqueProgress {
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
		const check = technique.checks.includes(id) && assistance === 'none';
		const origin = record.firstAttempt;
		// A later perfect replay cannot replace a first solve with help or unknown provenance.
		// Do not infer a check from a legacy best score or a superseded test suite.
		const started = Date.parse((origin ?? attempt).recordedAt);
		const fresh = seen.get(problemFamily(id)) === started;
		const independent = check && fresh && first && attempt.passedCases === attempt.totalCases &&
			cases.get(id) === attempt.totalCases && (!origin || (origin.assessment?.assistance === 'none' &&
				origin.checkSession === attempt.checkSession));
		const failed = record.lastFailedCheck ?? record.latest;
		if (technique.checks.includes(id) && fresh && !failed.passed && valid(failed, id, at) &&
			failed.assessment?.assistance === 'none' && (!passed || failed.recordedAt < attempt.recordedAt)) {
			failedAt = Math.max(failedAt, Date.parse(failed.recordedAt));
		}
		evidence.push({
			id, attemptId: attempt.attemptId, at: attempt.recordedAt,
			kind: !passed ? 'attempt' : technique.steps.includes(id) ? 'step' : independent ? 'check' : 'practice',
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
	const ready = !latest || (at - Date.parse(checks[0].at) >= day && (reviewDue || stage === 'solo'));
	const nextCheck = ready ? technique.checks.filter(id => !seen.has(problemFamily(id)) &&
		!reservedExercise(id, reserved) && cases.has(id))
		.sort((a,b) => (codingDifficultyRating(a)?.score ?? Infinity) - (codingDifficultyRating(b)?.score ?? Infinity))[0] : undefined;
	return { id: technique.id, title: technique.title, stage, attempted: !!written || evidence.length > 0, ...(written && { written }),
		reviewDue, ...(nextCheck && { nextCheck }), evidence };
}

export function roundProgress(progress: ProgressMap, now: Date, opened: readonly number[] = [],
	writing: readonly WrittenResult[] = []) {
	const seen = new Map<string, number>();
	for (const [id, record] of Object.entries(progress)) {
		const first = record.firstAttempt ?? record.firstSolved ?? record.best;
		if (!valid(first, id, now.getTime())) continue;
		const family = problemFamily(id);
		seen.set(family, Math.min(seen.get(family) ?? Infinity, Date.parse(first.recordedAt)));
	}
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
		const techniques = definitions.map(item => evidenceFor(item, progress, now.getTime(), seen, reserved, writtenByTechnique.get(item.id)));
		return {
			id, title, track, techniques,
			attempted: techniques.some(item => item.attempted),
			practised: techniques.filter(item => item.stage !== 'unstarted').length,
			solo: techniques.filter(item => item.stage === 'solo' || item.stage === 'transfer').length,
			transfer: techniques.filter(item => item.stage === 'transfer').length
		};
	});
	return { topics };
}

// This route is deliberately independent of the short list shown on Home.
// Even a technique with only one suitable problem can be tested before guided practice.
export function mixedCheck(topics: TopicProgress[], progress: ProgressMap) {
	const solved = Object.entries(progress).filter(([, record]) => record.solved);
	const ratings = solved.map(([id]) => codingDifficultyRating(id)?.score ?? 800).sort((a,b) => b - a);
	const target = Math.min(2000, (ratings[2] ?? ratings[0] ?? 800) + 100);
	const started = new Set(topics.filter(topic => topic.practised).map(topic => topic.id));
	const candidates = topics.flatMap(topic => {
		const definition = roundTopics.find(entry => entry.id === topic.id);
		if (!definition) return [];
		return topic.techniques.flatMap(item => {
			const id = item.nextCheck;
			if (!id) return [];
			const score = codingDifficultyRating(id)?.score;
			if (!score || score > target + 100) return [];
			const prior = item.stage === 'solo' || item.stage === 'transfer';
			const early = !topic.attempted && definition.prerequisites.some(key => !started.has(key));
			return [{
				id, priority: item.reviewDue ? 0 : prior ? 1 : item.stage === 'practised' ? 2 : early ? 4 : 3,
				frequency: definition.recent, distance: Math.abs(score - target),
				href: '/practice/' + encodeURIComponent(id) + '?mode=' + (prior ? 'transfer' : 'check')
			}];
		});
	});
	return candidates.sort((a,b) => a.priority - b.priority || a.distance - b.distance || b.frequency - a.frequency)[0];
}
