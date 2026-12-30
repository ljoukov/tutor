import { eligibleTransfer, skillEvidence } from '#lib/progress/skill-progress.js';
import { addAttempt, earliestSolve, type PracticeAttempt, type ProgressMap, type QuestionProgress } from '#lib/progress/model.ts';
import type { NextProblemRecommendation } from '#lib/progress/recommendations.svelte.ts';
import type { TextGrade } from '#lib/progress/text-completion.ts';
import { bankTopicId } from './bank-topics';
import { codingDifficulty, codingDifficultyRating, difficulties } from './difficulty';
import { adaptiveExercise, exercisesForSkill, skillById, skills, type Skill } from './skills';
import { findQuestion, questionTrack } from './index';
import { steppingStoneLinks } from './stepping-stones';
import { courseLessons } from './topics';
import type { PracticeQuestion } from './types';
import { walkthroughs } from './walkthroughs';

export type PracticeChoiceKind = 'check' | 'repair' | 'application' | 'transfer';

export interface PracticeChoice {
	question: PracticeQuestion;
	lesson: (typeof courseLessons)[number] | undefined;
	href: string;
	reason: string;
	kind: PracticeChoiceKind;
	skillId: string;
	introductory?: true;
	earlierCheck?: string;
	workedExampleHref?: string;
	targetRating?: number;
}

const lessons = new Map(courseLessons.map((lesson) => [lesson.id, lesson]));
const choiceLimit = 16;
const reviewIntervalMs = 86_400_000;
// The other introductory tasks teach a new idea using ordinary Python building blocks.
const introductoryPrerequisites: Readonly<Record<string, readonly string[]>> = {
	'rank': ['integer-rules'],
	'bounded-counts': ['digits-and-symbols']
};
const reasons: Record<PracticeChoiceKind, string> = {
	check: 'Try a short problem from a blank editor.',
	repair: 'Try a related problem first.',
	application: 'Try a new application.',
	transfer: 'Try a fresh problem and choose your own approach.'
};

function choice(question: PracticeQuestion, skill: Skill, kind: PracticeChoiceKind): PracticeChoice {
	const base = '/practice/' + encodeURIComponent(question.id);
	const topic = 'topic=' + encodeURIComponent(skill.id);
	const href = kind === 'transfer' ? base + '?mode=transfer' : base + '?' + topic + (kind === 'check' ? '&mode=check' : '');
	const workedExampleHref = kind === 'repair' && walkthroughs[skill.id]
		? '/curriculum?' + topic + '#worked-example' : undefined;
	return { question, href, kind, skillId: skill.id, lesson: lessons.get(skill.id), reason: reasons[kind], workedExampleHref };
}

function choices(skill: Skill, kind: PracticeChoiceKind, progress: ProgressMap, exclude?: string) {
	const role = kind === 'repair' ? 'prerequisite' : kind;
	return exercisesForSkill(skill.id, role)
		.filter(({ id }) => id !== exclude && suitableDifficulty(id, skill.id, progress) &&
			(kind === 'check' || kind === 'transfer' ? !progress[id] : !progress[id]?.solved) &&
			(kind !== 'check' || !solvedEquivalentCheck(id, progress)))
		.map((question) => choice(question, skill, kind));
}

function checkContext(id: string) {
	const placement = adaptiveExercise(id);
	return placement?.role === 'check' ? placement.skillId + '/' + placement.context : undefined;
}

// Several checks only change the names and input encoding of the same task.
const checksByContext = new Map<string, string[]>();
for (const skill of skills) {
	for (const { id } of exercisesForSkill(skill.id, 'check')) {
		const context = checkContext(id);
		if (context) checksByContext.set(context, [...(checksByContext.get(context) ?? []), id]);
	}
}

function solvedEquivalentCheck(id: string, progress: ProgressMap) {
	const context = checkContext(id);
	return context && checksByContext.get(context)?.some((other) => other !== id && progress[other]?.solved);
}

function attemptsByRecency(progress: ProgressMap) {
	return Object.values(progress).map((record) => record.latest)
		.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt) || b.attemptId.localeCompare(a.attemptId));
}

export function latestCodingAttempt(progress: ProgressMap) {
	return attemptsByRecency(progress)[0];
}

export function repairLabel(currentId: string, candidateId: string) {
	const current = codingDifficultyRating(currentId);
	const candidate = codingDifficultyRating(candidateId);
	return current && candidate && candidate.score < current.score ? 'Try a smaller problem' : 'Try a related problem';
}

function repairChoice(skill: Skill, progress: ProgressMap, current: string) {
	const target = codingDifficultyRating(current);
	if (!target) return;
	const noHarder = (id: string) => {
		const rating = codingDifficultyRating(id);
		return rating && rating.score <= target.score && difficulties.indexOf(rating.difficulty) <= difficulties.indexOf(target.difficulty);
	};
	// An authored step may teach the relevant operation in a different topic.
	// Keep independent checks and transfers in reserve.
	const linked: PracticeChoice[] = [];
	for (const [id, reason] of steppingStoneLinks.get(current) ?? []) {
		const role = adaptiveExercise(id)?.role;
		if (role === 'check' || role === 'transfer' || progress[id]?.solved || !noHarder(id)) continue;
		const topic = bankTopicId(id);
		const source = topic && skillById(topic);
		const question = findQuestion(id);
		if (!source || !question || !suitableDifficulty(id, source.id, progress)) continue;
		if (source.id !== skill.id && !canIntroduce(source.id, topicAttempts(progress))) continue;
		linked.push({ ...choice(question, source, 'repair'), reason });
	}
	if (linked.length) return linked.find(({ question }) => question.adaptive?.repairFor?.includes(current)) ?? linked[0];
	const placement = adaptiveExercise(current);
	if (!placement || placement.role === 'prerequisite') return;
	const smaller = choices(skill, 'repair', progress, current).filter(({ question }) => noHarder(question.id))
		.map((candidate) => ({ ...candidate, reason: repairLabel(current, candidate.question.id) + ' first.' }));
	const easy = smaller.filter(isEasy);
	const available = easy.length ? easy : smaller;
	return available.find(({ question }) => !progress[question.id]) ?? available[0];
}

export function smallerExercise(id: string, progress: ProgressMap) {
	const topic = bankTopicId(id);
	const skill = topic && skillById(topic);
	return skill ? repairChoice(skill, progress, id)?.question : undefined;
}

function firstOption(skill: Skill, progress: ProgressMap, exclude?: string) {
	const checks = choices(skill, 'check', progress, exclude);
	if (exclude) checks.sort(byRating);
	return checks[0] ?? choices(skill, 'application', progress, exclude)[0];
}

function byRating(a: PracticeChoice, b: PracticeChoice) {
	return (codingDifficultyRating(a.question.id)?.score ?? Infinity) - (codingDifficultyRating(b.question.id)?.score ?? Infinity);
}

function focusedCheckAfterRepair(skill: Skill, progress: ProgressMap, current: string) {
	const fresh = choices(skill, 'check', progress, current);
	if (fresh.length) return fresh.sort(byRating);
	return exercisesForSkill(skill.id, 'check').filter(({ id }) => {
		const record = progress[id];
		return id !== current && suitableDifficulty(id, skill.id, progress) && record && !record.solved && record.latest.assessment?.mode === 'check' &&
			record.latest.assessment.assistance === 'none' && record.best.assessment?.assistance !== 'used';
	}).map((question) => ({ ...choice(question, skill, 'check'), reason: 'Try this short problem again.' }));
}

// Only infer a return to an unfinished problem when its linked step was the
// next problem attempted and the learner has just solved that step for the first time.
function afterSteppingStone(progress: ProgressMap, step: PracticeAttempt | undefined, previous: PracticeAttempt | undefined) {
	if (!step?.passed || step.assessment || !previous || previous.passed || progress[previous.questionId].solved) return;
	if (firstPass(progress[step.questionId])?.attemptId !== step.attemptId) return;
	const gap = Date.parse(step.recordedAt) - Date.parse(previous.recordedAt);
	if (gap <= 0 || gap > 7 * reviewIntervalMs) return;
	if (!steppingStoneLinks.get(previous.questionId)?.some(([id]) => id === step.questionId)) return;
	const topic = bankTopicId(previous.questionId);
	const skill = topic && skillById(topic);
	if (!skill) return;
	// Keep the original draft for ordinary practice. An assessment needs fresh
	// evidence in its own skill, even if the step belonged to a different one.
	if (previous.assessment) return focusedCheckAfterRepair(skill, progress, step.questionId)[0];
	const question = findQuestion(previous.questionId);
	if (!question || !suitableDifficulty(question.id, skill.id, progress)) return;
	return { ...choice(question, skill, 'application'), reason: 'Return to the problem you were working on.' };
}

function unresolvedDifficulty(skillId: string, progress: ProgressMap) {
	const challenges = Object.fromEntries(Object.entries(progress).filter(([id]) => {
		const exercise = adaptiveExercise(id);
		return exercise?.skillId === skillId && exercise.role !== 'prerequisite';
	}));
	return latestCodingAttempt(challenges)?.passed === false;
}

function firstPass(record: QuestionProgress) {
	if (!record.solved) return;
	// Replaying a previously solved task cannot turn an assisted solve into a fresh independent pass.
	return record.firstSolved ?? earliestSolve(record.best, record.latest, record.firstIndependent, record.lastIndependent);
}

function acceptedWithoutRecordedHelp(record: QuestionProgress) {
	const first = firstPass(record);
	return first && first.assessment?.assistance !== 'used';
}

function suitableDifficulty(id: string, skillId: string, progress: ProgressMap) {
	if (codingDifficulty(id) !== 'Hard') return true;
	const medium = Object.entries(progress).filter(([id, record]) => bankTopicId(id) === skillId &&
		codingDifficulty(id) === 'Medium' && acceptedWithoutRecordedHelp(record)).map(([, record]) => record);
	return medium.length >= 2 || medium.some(hasIndependentPass);
}

function stageEvidence(progress: ProgressMap) {
	const accepted = new Map<Skill['track'], { passed: number; applied: boolean }>();
	let highest: Skill['track'] = 1;
	for (const [id, record] of Object.entries(progress)) {
		if (!acceptedWithoutRecordedHelp(record)) continue;
		const exercise = adaptiveExercise(id);
		const skill = exercise && skillById(exercise.skillId);
		const question = !skill && findQuestion(id);
		const track = skill?.track ?? (question ? questionTrack(question) : undefined);
		if (!track) continue;
		const stage = accepted.get(track) ?? { passed: 0, applied: false };
		stage.passed++;
		stage.applied ||= exercise?.role === 'application' || exercise?.role === 'transfer';
		if (exercise?.role !== 'prerequisite' && track > highest) highest = track;
		accepted.set(track, stage);
	}
	return { accepted, highest };
}

function advancedApplications(skill: Skill, progress: ProgressMap) {
	return choices(skill, 'application', progress).filter(({ question }) => codingDifficulty(question.id) !== 'Easy')
		.sort((a, b) => Number(codingDifficulty(a.question.id) === 'Hard') - Number(codingDifficulty(b.question.id) === 'Hard'));
}

export function chooseExerciseForSkill(skillId: string, progress: ProgressMap, now = new Date()) {
	const skill = skillById(skillId);
	if (!skill) return undefined;
	const [latest, before] = attemptsByRecency(progress);
	const followup = afterSteppingStone(progress, latest, before);
	if (followup?.skillId === skillId) return followup;
	const records = Object.fromEntries(Object.entries(progress).filter(([id]) => bankTopicId(id) === skillId));
	const previous = latestCodingAttempt(records);
	const role = previous && adaptiveExercise(previous.questionId)?.role;
	if (previous && !previous.passed) {
		const repair = repairChoice(skill, progress, previous.questionId);
		if (repair || role !== 'prerequisite') return repair ?? firstOption(skill, progress, previous.questionId);
	}
	if (!(role === 'prerequisite' && unresolvedDifficulty(skill.id, progress))) {
		const next = ratedOptions(progress, topicAttempts(progress), latest)
			.find((option) => option.skillId === skillId);
		if (next) return next;
	}
	const state = skillEvidence(records, now).get(skillId);
	const freshCheck = !state?.checks.length || unresolvedDifficulty(skill.id, records);
	const repaired = role === 'prerequisite';
	if (role === 'check' || role === 'application') {
		const applications = choices(skill, 'application', progress, previous.questionId);
		const next = role === 'application' ? advancedApplications(skill, progress)[0] : applications[0];
		if (next) return next;
	}
	const remaining = freshCheck && repaired
		? focusedCheckAfterRepair(skill, progress, previous.questionId)
		: choices(skill, freshCheck ? 'check' : 'application', progress);
	const review = exercisesForSkill(skill.id, 'application').find(({ id }) => suitableDifficulty(id, skill.id, progress))
		?? exercisesForSkill(skill.id, 'prerequisite').find(({ id }) => suitableDifficulty(id, skill.id, progress));
	return remaining[0] ?? firstOption(skill, progress) ?? (review && choice(review, skill, 'application'));
}

function distinct(options: PracticeChoice[]) {
	const seen = new Set<string>();
	const checks = new Set<string>();
	const shortlist: PracticeChoice[] = [];
	for (const option of options) {
		if (seen.has(option.question.id)) continue;
		const key = checkContext(option.question.id);
		if (key) {
			if (checks.has(key)) continue;
			checks.add(key);
		}
		seen.add(option.question.id);
		shortlist.push(option);
		if (shortlist.length === choiceLimit) break;
	}
	return shortlist;
}

function withAlternativeChoices(priority: PracticeChoice[], progress: ProgressMap, forward: () => PracticeChoice[]) {
	const options = distinct(priority);
	const count = options.filter(({ question }, index) => index === 0 || !progress[question.id]?.solved).length;
	if (!count || count >= 3) return options;
	const included = new Set(options.map(({ question }) => question.id));
	const alternatives = distinct(forward()).filter(({ question }) => !included.has(question.id) && !progress[question.id]?.solved);
	return [...options, ...alternatives.slice(0, Math.min(3 - count, choiceLimit - options.length))];
}

function isEasy({ question }: PracticeChoice) {
	return codingDifficulty(question.id) === 'Easy';
}

function isWithinIntroductoryLevel({ question }: PracticeChoice) {
	const difficulty = codingDifficulty(question.id);
	return difficulty === 'Easy' || difficulty === 'Medium';
}

function topicAttempts(progress: ProgressMap) {
	const attempted = new Map<string, QuestionProgress[]>();
	for (const [id, record] of Object.entries(progress)) {
		const topic = bankTopicId(id);
		if (!topic) continue;
		const previous = attempted.get(topic) ?? [];
		previous.push(record);
		attempted.set(topic, previous);
	}
	return attempted;
}

function outstandingCheck(records: QuestionProgress[]) {
	const failed = records.map(({ latest }) => latest)
		.filter(({ passed, assessment }) => !passed && assessment?.mode === 'check' && assessment.assistance === 'none')
		.sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))[0];
	if (!failed || records.some(({ lastIndependent, latest, best }) => [lastIndependent, latest, best].some((attempt) =>
		attempt?.passed && attempt.assessment?.assistance === 'none' && attempt.recordedAt > failed.recordedAt))) return undefined;
	return failed;
}

function hasIndependentPass(record: QuestionProgress) {
	return firstPass(record)?.assessment?.assistance === 'none';
}

function ratedOptions(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, prior?: PracticeAttempt, reviews: PracticeChoice[] = []) {
	const levels = new Map<string, number>();
	const independentProblems = new Set<string>();
	for (const [id, record] of Object.entries(progress)) {
		if (adaptiveExercise(id)?.role === 'prerequisite' || !hasIndependentPass(record)) continue;
		const topic = bankTopicId(id);
		const score = codingDifficultyRating(id)?.score;
		if (!topic || score === undefined) continue;
		independentProblems.add(checkContext(id) ?? id);
		levels.set(topic, Math.max(levels.get(topic) ?? 0, score));
	}
	const [strongest] = [...levels].sort((a, b) => b[1] - a[1]);
	const broadEvidence = levels.size >= 2 && independentProblems.size >= 3;
	if (!strongest || (strongest[1] < 1300 && (!broadEvidence || strongest[1] < 900))) return [];

	// A strong solution can raise the starting point elsewhere. Larger jumps
	// require independent work in the topic where they will be used.
	const baseline = Math.max(1000, Math.min(1300, strongest[1] - 200));
	const current = prior && bankTopicId(prior.questionId);
	const currentScore = prior && codingDifficultyRating(prior.questionId)?.score;
	const focus = prior?.passed && currentScore && currentScore >= baseline - 100 &&
		prior.assessment?.assistance === 'none' ? current : strongest[0];

	const targets = new Map<string, number>();
	const perTopic = skills.flatMap((skill) => {
		if ((!prior?.passed && current === skill.id) || !canIntroduce(skill.id, attempted) ||
			outstandingCheck(attempted.get(skill.id) ?? [])) return [];
		const level = levels.get(skill.id);
		const target = Math.min(2000, Math.max(baseline, (level ?? 0) + 100));
		targets.set(skill.id, target);
		const ceiling = Math.min(2000, Math.max(baseline, (level ?? 0) + 200));
		const options = exercisesForSkill(skill.id).flatMap((question) => {
			const role = adaptiveExercise(question.id)?.role;
			const score = codingDifficultyRating(question.id)?.score;
			if (progress[question.id] || !score || score > ceiling || score < target - 200 ||
				(role !== 'check' && role !== 'application') || solvedEquivalentCheck(question.id, progress)) return [];
			if (score < baseline - 100 || (score >= 1500 && (level ?? 0) < score - 200)) return [];
			return [{ ...choice(question, skill, role), targetRating: target, score,
				reason: level && score > level ? 'Try a step up in this topic.' : 'Try a problem near your current practice level.' }];
		}).sort((a, b) => Math.abs(a.score - target) - Math.abs(b.score - target) ||
			Number(a.kind !== 'check') - Number(b.kind !== 'check'));
		return options.length ? [options] : [];
	}).sort(([a], [b]) => Number(b.skillId === focus && b.score >= b.targetRating) -
		Number(a.skillId === focus && a.score >= a.targetRating) ||
		Math.abs(a.score - a.targetRating) - Math.abs(b.score - b.targetRating) ||
		Number(a.kind !== 'check') - Number(b.kind !== 'check') ||
		Number(attempted.has(a.skillId)) - Number(attempted.has(b.skillId)));
	// Cover useful alternatives before filling the shortlist with another
	// problem on the same topic.
	const ranked: PracticeChoice[] = [...perTopic.map(([first]) => first), ...perTopic.flatMap((options) => options.slice(1, 2))];
	// A delayed transfer is still due after the learner exhausts ordinary tasks in that topic.
	const review = reviews.flatMap((option) => {
		const targetRating = targets.get(option.skillId);
		const score = codingDifficultyRating(option.question.id)?.score;
		if (!targetRating || !score || score > targetRating || score < targetRating - 200) return [];
		return [{ ...option, targetRating, distance: targetRating - score }];
	}).sort((a, b) => a.distance - b.distance)[0];
	if (review) ranked.splice(1, 0, review);
	return ranked;
}

function canIntroduce(skillId: string, attempted: ReturnType<typeof topicAttempts>) {
	return (introductoryPrerequisites[skillId] ?? []).every((id) => !outstandingCheck(attempted.get(id) ?? []));
}

function earlierFoundation(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, current: string, now: Date) {
	const prior = [...attempted].flatMap(([id, records]) => {
		if (id === bankTopicId(current)) return [];
		const failed = outstandingCheck(records);
		if (!failed || codingDifficulty(failed.questionId) !== 'Easy') return [];
		const age = now.getTime() - Date.parse(failed.recordedAt);
		return age >= 0 && age <= 7 * reviewIntervalMs ? [{ id, failed }] : [];
	}).sort((a, b) => b.failed.recordedAt.localeCompare(a.failed.recordedAt));
	for (const { id, failed } of prior) {
		const skill = skillById(id);
		const question = findQuestion(failed.questionId);
		if (!skill || !question) continue;
		const authored = exercisesForSkill(skill.id, 'prerequisite').find(({ id, adaptive }) =>
			codingDifficulty(id) === 'Easy' && adaptive?.repairFor?.includes(failed.questionId));
		const context = adaptiveExercise(question.id)?.context;
		const check = choices(skill, 'check', progress).find((option) => isEasy(option) &&
			(authored || adaptiveExercise(option.question.id)?.context === context));
		const next = authored && !progress[authored.id] ? choice(authored, skill, 'repair') : check ?? choice(question, skill, 'check');
		const reason = next.question.id === question.id ? 'Retry an earlier foundational check.' : 'Revisit an earlier check with a short related problem.';
		return { ...next, earlierCheck: failed.questionId, reason };
	}
	return undefined;
}

function shortIntroductions(skill: Skill, progress: ProgressMap) {
	return exercisesForSkill(skill.id, 'prerequisite').filter(({ id }) => !progress[id] && codingDifficulty(id) === 'Easy')
		.map((entry) => ({ ...choice(entry, skill, 'application'), reason: 'Try a short introduction to this topic.' }));
}

function introductoryOptions(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, current?: Skill) {
	const unvisited = skills.flatMap((skill) => {
		if (attempted.has(skill.id) || !canIntroduce(skill.id, attempted)) return [];
		const check = choices(skill, 'check', progress).find(isEasy);
		if (check) return [{ ...check, reason: 'Try a short check in a new topic.' }];
		// These topics start with a small prerequisite exercise before a harder check.
		return shortIntroductions(skill, progress).slice(0, 1);
	});
	if (!unvisited.length) return [];

	const track = (option: PracticeChoice) => skillById(option.skillId)!.track;
	const started = new Map<Skill['track'], number>();
	for (const skill of skills) {
		if (attempted.has(skill.id)) started.set(skill.track, (started.get(skill.track) ?? 0) + 1);
	}
	const tracks = [...new Set(unvisited.map(track))].sort((a, b) => (started.get(a) ?? 0) - (started.get(b) ?? 0) || a - b);
	const openings = tracks.flatMap((number) => unvisited.filter((option) => track(option) === number));

	if (current && attempted.get(current.id)?.length === 1 && canIntroduce(current.id, attempted)) {
		const followups = [...choices(current, 'application', progress), ...choices(current, 'check', progress), ...shortIntroductions(current, progress)]
			.filter((option) => !progress[option.question.id] && isEasy(option));
		if (followups.length) return [...followups, ...openings.slice(0, Math.max(0, 3 - followups.length))];
	}

	const preferred = openings.filter((option) => track(option) === tracks[0]);
	return preferred.length >= 3 ? preferred : openings.slice(0, 3);
}

function introductoryChoices(options: PracticeChoice[]) {
	return options.map((option) => ({ ...option, introductory: true as const }));
}

function revisitFoundations(progress: ProgressMap, attempted: ReturnType<typeof topicAttempts>, performance: ReturnType<typeof stageEvidence>) {
	return skills.flatMap((skill) => {
		if (performance.accepted.has(skill.track) || !canIntroduce(skill.id, attempted)) return [];
		const fresh = [...choices(skill, 'check', progress), ...shortIntroductions(skill, progress)].find(isEasy);
		if (fresh) return [fresh];
		const retry = exercisesForSkill(skill.id, 'check').find(({ id }) => codingDifficulty(id) === 'Easy');
		return retry ? [{ ...choice(retry, skill, 'check'), reason: 'Try a short foundational check again.' }] : [];
	});
}

function writtenNeedsRepair(verdict: TextGrade['verdict'] | undefined) {
	return verdict === 'partial' || verdict === 'incorrect';
}

function relatedPracticeOptions(progress: ProgressMap, questionIds: readonly string[], verdict?: TextGrade['verdict']) {
	const options: PracticeChoice[] = [];
	const allowRepair = writtenNeedsRepair(verdict);
	const floor = stageEvidence(progress).highest;
	for (const id of questionIds) {
		if (progress[id]?.solved) continue;
		const placement = adaptiveExercise(id);
		if (!placement || solvedEquivalentCheck(id, progress)) continue;
		const skill = skillById(placement.skillId);
		const question = skill && findQuestion(id);
		if (!question || !skill || !suitableDifficulty(id, skill.id, progress)) continue;
		if (!allowRepair && (skill.track < floor || placement.role === 'prerequisite')) continue;
		const kind = placement.role === 'prerequisite' && allowRepair ? 'repair' : placement.role === 'check' ? 'check' : 'application';
		options.push(choice(question, skill, kind));
	}
	return distinct(options);
}

export function practiceOptions(progress: ProgressMap, submitted?: PracticeAttempt, now = new Date()): PracticeChoice[] {
	if (submitted && !progress[submitted.questionId]) {
		progress = { ...progress, [submitted.questionId]: addAttempt(undefined, submitted) };
	}
	const [latest, before] = attemptsByRecency(progress);
	const prior = submitted ?? latest;
	const followup = prior?.attemptId === latest?.attemptId ? afterSteppingStone(progress, prior, before) : undefined;
	const currentExercise = prior && adaptiveExercise(prior.questionId);
	const currentTopic = prior && bankTopicId(prior.questionId);
	const current = currentTopic ? skillById(currentTopic) : undefined;
	const currentQuestion = prior && findQuestion(prior.questionId);
	const attempted = topicAttempts(progress);
	const evidence = skillEvidence(progress, now);
	const different = skills.filter(({ id }) => id !== current?.id && (attempted.has(id) || canIntroduce(id, attempted)));
	const interleaved = different.flatMap((skill) => {
		if (evidence.get(skill.id)?.checks.length) return [];
		const checks = choices(skill, 'check', progress);
		const tried = attempted.get(skill.id)?.some(acceptedWithoutRecordedHelp);
		const check = (tried && checks.find(({ question }) => codingDifficulty(question.id) === 'Medium')) || checks[0];
		return check ? [check] : [];
	});
	const performance = stageEvidence(progress);
	const track = current?.track ?? (currentQuestion && questionTrack(currentQuestion)) ?? 1;
	const stage = performance.accepted.get(track);
	const comfortable = stage && stage.passed >= 3 && stage.applied;
	const passedHard = prior?.passed && prior.assessment?.assistance !== 'used' &&
		codingDifficulty(prior.questionId) === 'Hard' && currentExercise?.role !== 'prerequisite';
	const nextTrack = track < 3 && (comfortable || passedHard) ? track + 1 : track;
	const preferredTrack = Math.max(nextTrack, performance.highest);
	const advancingChecks = interleaved.filter(({ skillId }) => skillById(skillId)?.track === preferredTrack);
	const transferGroups = [...different, ...(current ? [current] : [])]
		.map((skill) => {
			const state = evidence.get(skill.id);
			const dueAt = state?.dueAt;
			if (dueAt === undefined || dueAt > now.getTime()) return [];
			return choices(skill, 'transfer', progress, prior?.questionId)
				.filter(({ question }) => {
					const technique = adaptiveExercise(question.id);
					return technique && eligibleTransfer(state, technique.context, now.getTime());
				});
		});
	const transfers = transferGroups.flatMap((group) => group.slice(0, 3));
	const transferSkills = new Set(transfers.map(({ skillId }) => skillId));
	const reviewApplications = different.flatMap((skill) => {
		const dueAt = evidence.get(skill.id)?.dueAt;
		if (dueAt === undefined || dueAt > now.getTime() || transferSkills.has(skill.id)) return [];
		const applications = exercisesForSkill(skill.id, 'application').filter(({ id }) => suitableDifficulty(id, skill.id, progress));
		const recentPass = applications.some(({ id }) => {
			const latest = progress[id]?.latest;
			return latest?.passed && now.getTime() - Date.parse(latest.recordedAt) < reviewIntervalMs;
		});
		if (recentPass) return [];
		const exercise = applications.find(({ id }) => !progress[id]) ?? applications.find(({ id }) => !progress[id]?.solved) ?? applications[0];
		return exercise ? [{ ...choice(exercise, skill, 'application'), reason: 'Revisit this technique in a practice problem.' }] : [];
	});
	const mixedReviews = transfers.filter(({ skillId }) => skillId !== current?.id);

	const easyPass = prior?.passed && codingDifficulty(prior.questionId) === 'Easy';
	const introductory = introductoryOptions(progress, attempted, easyPass ? current : undefined);
	const repair = current && prior && !prior.passed ? repairChoice(current, progress, prior.questionId) : undefined;
	const otherApplications = () => different.flatMap((skill) => choices(skill, 'application', progress).slice(0, 1));
	const withForwardChoices = (priority: PracticeChoice[]) => withAlternativeChoices(priority, progress,
		() => [...advancingChecks, ...interleaved, ...mixedReviews, ...otherApplications()]);
	const rated = ratedOptions(progress, attempted, prior,
		transferGroups.flat().filter(({ skillId }) => skillId !== current?.id));
	const introductoryPhase = introductory.length > 0 || performance.accepted.size < 3;
	if (followup && (rated.length || !introductoryPhase)) return withForwardChoices([followup, ...rated]);
	if (rated.length) {
		if (current && prior && currentExercise?.role === 'prerequisite' && unresolvedDifficulty(current.id, progress)) {
			const check = focusedCheckAfterRepair(current, progress, prior.questionId)[0];
			if (check) return withForwardChoices([check, ...rated]);
		}
		const earlier = prior?.passed ? earlierFoundation(progress, attempted, prior.questionId, now) : undefined;
		return withForwardChoices([...(repair ? [repair] : []), rated[0], ...(earlier ? [earlier] : []), ...rated.slice(1)]);
	}
	if (introductoryPhase) {
		const foundations = introductory.length ? introductory : revisitFoundations(progress, attempted, performance);
		const withFoundations = (priority: PracticeChoice[]) => withAlternativeChoices(priority, progress, () =>
			introductoryChoices(different.flatMap((skill) => {
				const fresh = attempted.has(skill.id) ? choices(skill, 'application', progress) : [
					...choices(skill, 'check', progress), ...shortIntroductions(skill, progress)
				];
				return fresh.filter(isEasy).slice(0, 1);
			})));
		if (followup && isWithinIntroductoryLevel(followup)) return withFoundations(introductoryChoices([followup, ...foundations]));
		if (current && prior && !prior.passed) {
			const next = foundations.filter(({ skillId }) => skillId !== current.id);
			if (repair && isWithinIntroductoryLevel(repair)) next.unshift(repair);
			return withFoundations(introductoryChoices(next));
		}
		if (current && prior && currentExercise?.role === 'prerequisite' && unresolvedDifficulty(current.id, progress)) {
			const checks = focusedCheckAfterRepair(current, progress, prior.questionId).filter(isWithinIntroductoryLevel);
			const easy = checks.filter(isEasy);
			const followups = easy.length ? easy : checks.length ? checks : shortIntroductions(current, progress);
			if (followups.length) return withFoundations(introductoryChoices(followups));
		}
		// A spaced check can be the second problem in a topic during the introductory pass.
		const reviews = [...mixedReviews, ...reviewApplications].filter((option) =>
			isEasy(option) && (attempted.get(option.skillId)?.length ?? 0) < 2);
		const next = introductoryChoices(foundations);
		const earlier = prior?.passed ? earlierFoundation(progress, attempted, prior.questionId, now) : undefined;
		if (earlier && next.length) {
			return withFoundations([next[0], { ...earlier, introductory: true }, ...reviews.slice(0, 3), ...next.slice(1)]);
		}
		return withFoundations([...reviews.slice(0, 3), ...next]);
	}

	if (current && prior) {
		if (!prior.passed) {
			return withForwardChoices([...(repair ? [repair] : []), ...interleaved, ...transfers]);
		}
		if (currentExercise?.role === 'check') {
			const applicationsOnLevel = comfortable ? advancedApplications(current, progress) : [];
			if (applicationsOnLevel.length) return withForwardChoices([...applicationsOnLevel.slice(0, 4), ...advancingChecks]);
			const applications = choices(current, 'application', progress, prior.questionId);
			if (!comfortable && applications.length) return withForwardChoices(applications);
		}
		const lastCheck = evidence.get(current.id)?.checks.at(-1)?.attempt;
		if (currentExercise?.role === 'prerequisite' && ((!lastCheck && !comfortable) || unresolvedDifficulty(current.id, progress))) {
			const checksAfterRepair = focusedCheckAfterRepair(current, progress, prior.questionId);
			if (checksAfterRepair.length) return withForwardChoices(checksAfterRepair);
			const applications = choices(current, 'application', progress);
			if (applications.length) return withForwardChoices(applications);
		}
	}

	if (mixedReviews.length) return withForwardChoices(mixedReviews);
	if (reviewApplications.length) return withForwardChoices(reviewApplications);
	if (prior?.passed && current && !passedHard && (currentExercise?.role === 'application' || comfortable)) {
		const applications = advancedApplications(current, progress);
		if (applications.length) return withForwardChoices([...applications.slice(0, 4), ...(comfortable ? advancingChecks : [])]);
	}
	// A review of the same skill may wait one more problem so the method is not telegraphed.
	const applications = otherApplications();
	const onLevel = [...advancingChecks, ...applications.filter(({ skillId }) => skillById(skillId)?.track === preferredTrack)];
	if (prior?.passed && onLevel.length) return withForwardChoices(onLevel);
	const ordinary = distinct([...interleaved, ...transfers, ...applications,
		...(current ? choices(current, 'check', progress, prior?.questionId) : [])]);
	if (ordinary.length) return ordinary;
	const review = [...different, ...(current ? [current] : [])].flatMap((skill) =>
		exercisesForSkill(skill.id, 'application').filter(({ id }) => id !== prior?.questionId && suitableDifficulty(id, skill.id, progress))
			.slice(0, 1).map((question) => choice(question, skill, 'application')));
	return distinct(review);
}

export function practiceOptionsForText(progress: ProgressMap, relatedIds: readonly string[], verdict?: TextGrade['verdict'], now = new Date()) {
	const forward = practiceOptions(progress, undefined, now).filter(({ kind }) => kind !== 'repair');
	const attempted = topicAttempts(progress);
	let related = relatedPracticeOptions(progress, relatedIds, verdict).filter(({ skillId }) =>
		attempted.has(skillId) || canIntroduce(skillId, attempted));
	if (forward.some(({ introductory }) => introductory)) {
		related = introductoryChoices(related.filter(isEasy));
	}
	const forwardIds = new Set(forward.map(({ question }) => question.id));
	// Once coding has established a pace, a correct answer can refine that path without restarting it.
	const relevant = writtenNeedsRepair(verdict) || !Object.values(progress).some(({ solved }) => solved)
		? related : related.filter(({ question }) => forwardIds.has(question.id));
	return distinct([...relevant, ...forward]);
}

function nextPracticeContext(progress: ProgressMap, recommendation: NextProblemRecommendation | null,
	submitted: PracticeAttempt | undefined, now: Date) {
	const prior = submitted ?? latestCodingAttempt(progress);
	const textDate = recommendation?.basedOnTextAt;
	const latestText = !submitted && textDate && (!prior || textDate > prior.recordedAt ||
		(textDate === prior.recordedAt && recommendation!.basedOnAttemptId >= prior.attemptId));
	const currentRecommendation = recommendation && (latestText || prior?.attemptId === recommendation.basedOnAttemptId)
		? recommendation : null;
	const options = latestText && recommendation
		? practiceOptionsForText(progress, recommendation.relatedPicks ?? (recommendation.relatedToText === false ? [] : [recommendation.questionId]),
			recommendation.relatedPicks?.length || recommendation.relatedToText ? recommendation.basedOnTextVerdict : undefined, now)
		: practiceOptions(progress, submitted, now);
	const suggested = options.find(({ question }) => question.id === currentRecommendation?.questionId);
	const resultAccepted = latestText ? !writtenNeedsRepair(currentRecommendation?.basedOnTextVerdict) : prior?.passed;
	const primary = suggested && currentRecommendation
		? { ...suggested, reason: suggested.kind === 'transfer' || resultAccepted ? suggested.reason : currentRecommendation.reason }
		: options[0];
	return { primary, options, picks: currentRecommendation?.picks ?? [] };
}

export function chooseNextExercise(
	progress: ProgressMap, recommendation: NextProblemRecommendation | null, submitted?: PracticeAttempt, now = new Date()
) {
	return nextPracticeContext(progress, recommendation, submitted, now).primary;
}

export function rankPracticeAlternatives<T extends { skillId: string }>(
	primarySkillId: string, eligible: readonly T[], ranked: readonly T[] = []
) {
	const selected = new Set(ranked);
	const topics = new Set([primarySkillId, ...ranked.map(({ skillId }) => skillId)]);
	const varied: T[] = [];
	const repeated: T[] = [];
	for (const option of eligible) {
		if (selected.has(option)) continue;
		(topics.has(option.skillId) ? repeated : varied).push(option);
		topics.add(option.skillId);
	}
	return [...selected, ...varied, ...repeated].slice(0, 2);
}

export function choosePracticeRecommendations(progress: ProgressMap, recommendation: NextProblemRecommendation | null, now = new Date()) {
	const { primary, options, picks } = nextPracticeContext(progress, recommendation, undefined, now);
	if (!primary) return [];
	const eligible = options.filter(({ question }) => question.id !== primary.question.id && !progress[question.id]?.solved);
	const byId = new Map(eligible.map((option) => [option.question.id, option]));
	const ranked = picks.flatMap((id) => byId.get(id) ?? []);
	return [primary, ...rankPracticeAlternatives(primary.skillId, eligible, ranked)];
}
