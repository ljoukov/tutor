import { findQuestion } from './index';
import { paperCoverage } from './coverage';
import { papers } from './papers';
import { findWrittenSubject, type WrittenSubject } from './written';
import { earlyContext } from './text-context/early';
import { middleContext } from './text-context/middle';
import { recentContext } from './text-context/recent';
import { originalFollowups } from './text-context/original.server';

const rules = { ...earlyContext, ...middleContext, ...recentContext };

const foundationPairs = [
	['longest-run', 'foundation-run-trace'],
	['look-and-say', 'foundation-group-trace'],
	['repayment-rounding', 'foundation-rounding-trace'],
	['sequence-digit', 'foundation-digit-trace'],
	['gaps-between-readings', 'foundation-pair-trace']
] as const;

const standaloneRules: Record<string, string> = {
	'2007-q3b': 'On every round rewrite each old symbol at once: P becomes QR, Q becomes P, R becomes RS and S becomes SR. Letters produced this round are first rewritten in the next round.',
	'2009-q2b': 'A removable group contains at least two cells of the same letter, connected by a path of shared edges. Include every connected matching cell in its group. Diagonal contacts alone do not connect cells.',
	'2009-q3b': 'Each arrangement is an ordered list whose entries sum to 14. Assemble one arrangement at a time from a single stock of blocks, then return its blocks to the stock. The stock must be sufficient for every arrangement.',
	'2009-q3d': 'A composition is an ordered list of positive parts adding to the target. A palindromic composition is unchanged on reversing the list of its parts.',
	'2010-q2d': 'Each complete state records the cell under the cube, its heading, which labelled faces point in each direction, and every grid cell value (0 through 3). The next state is determined by this information.',
	'2010-q3b': 'Each move fills a jug to capacity, empties a jug, or pours from one jug into the other until the source is empty or the destination is full. Record the amounts in capacity order.',
	'2010-q3c': 'Start with both jugs empty. One move may fill a jug to capacity, empty a jug or pour until the source is empty or the destination is full. To measure an amount it must appear in a single jug.',
	'2010-q3d': 'A legal move fills a jug completely, empties it completely, or pours into another until the source empties or the destination fills. You cannot stop a pour midway.',
	'2011-q3c': 'Use ordinary increasing numerical order, with the first result numbered 1. A digit and its mirror partner must add to 8; this also applies to a middle digit paired with itself.',
	'2012-q2b': 'With a memory switch, a train arriving from a branch exits by the stem and leaves the switch pointing at that branch. A train entering from the stem exits along the branch currently selected.',
	'2016-q1b': middleContext['2016-q1'].rules,
	'2016-q1d': middleContext['2016-q1'].rules,
	'2017-q2b': 'A unit square is claimed by the player who draws its fourth boundary edge. Claim every square completed by this edge. Completing at least one square grants another turn.',
	'2017-q2d': 'A unit square is complete when all four of its edges have been drawn. A single move adds one previously missing edge between adjacent dots.',
	'2018-q3b': 'Each edge is one step. Distance counts edges in a shortest path. The diameter is the largest distance between any two vertices.',
	'2018-q3c': 'Two permutations are reachable from one another if a finite sequence of the legal moves changes one into the other.',
	'2019-q1b': middleContext['2019-q1'].rules,
	'2019-q1c': 'A positive decimal palindrome reads the same forwards and backwards. Its first digit is nonzero. Both summands must be positive; they may be equal.',
	'2013-q3c': 'Number a row of lights from the left starting at 1. A press adds 1 modulo 3 to its cell and each existing immediate neighbour. There is no wraparound between the ends.',
	'2013-q3d': 'Each light has state 0, 1 or 2. Pressing a cell advances its own state and the state of each immediate neighbour by one modulo 3. Cells beyond the two ends do not exist.',
	'2016-q1c': middleContext['2016-q1'].rules,
	'2016-q3c': 'Join two different vertices by one undirected edge if their absolute difference is 1, 2 or 4.',
	'2017-q1c': 'Use the three letters A, B and C. Each adjacent pair becomes one letter. Equal letters stay the same and two different letters become the missing third letter. Update every overlapping pair from the original row.',
	'2021-q1c': middleContext['2021-q1'].rules
};

export interface TextProblemLink { id: string; title: string; skill: string; marks?: number }
export interface TextProblemContext {
	title: string;
	rules: string;
	example?: string;
	diagram?: string;
	partContext?: string;
	coding?: { id:string; title:string };
	source?: string;
}

const byQuestion = new Map<string, TextProblemLink[]>();
const bySubject = new Map<string,string>();
function associate(questionId: string, subjectId: string) {
	const subject = findWrittenSubject(subjectId);
	if (!subject || !findQuestion(questionId)) return;
	const links = byQuestion.get(questionId) ?? [];
	if (!links.some(({ id }) => id === subjectId)) {
		links.push({ id:subject.id, title:subject.title, skill:subject.skill, ...(subject.marks !== undefined && {marks:subject.marks}) });
		byQuestion.set(questionId,links);
	}
	if (!bySubject.has(subjectId)) bySubject.set(subjectId,questionId);
}
for (const [questionId, subjectId] of foundationPairs) associate(questionId,subjectId);
for (const { id, questionIds } of originalFollowups) for (const questionId of questionIds) associate(questionId,id);
for (const { year, track, parts } of paperCoverage) {
	const code = parts.find((p) => p.kind === 'code');
	for (const part of parts.filter((p) => p.kind === 'written')) {
		const id = year + '-q' + track + part.part;
		for (const questionId of part.practiceIds) associate(questionId,id);
		for (const questionId of code?.practiceIds ?? []) associate(questionId,'paper-' + id);
	}
}

export function textProblemsForQuestion(id: string): TextProblemLink[] {
	return byQuestion.get(id) ?? [];
}

export function textProblemContext(subject: WrittenSubject): TextProblemContext | null {
	const id = bySubject.get(subject.id);
	const question = id ? findQuestion(id) : undefined;
	const coding = question ? { id:question.id, title:question.title } : undefined;
	const paper = /^paper-(\d{4})-q([123])([b-f])$/.exec(subject.id);
	if (paper) {
		const [,year,track,part] = paper;
		const setup = rules[year + '-q' + track];
		const entry = papers.find((p) => p.year === Number(year))?.questions.find((q) => q.number === Number(track));
		if (!setup || !entry) return null;
		const title = entry.showTitle === false ? entry.skill : entry.title;
		return { title, rules:setup.rules, example:setup.example, diagram:setup.diagram, partContext:setup.parts?.[part], coding, source:subject.source };
	}
	const needsCodingRules = subject.id.startsWith('reason-') || /^(2007-q2[bcd]|2010-q2b)$/.test(subject.id);
	if (question && needsCodingRules) {
		const example = question.examples[0];
		return { title:question.title, rules:question.prompt, example:example?.explanation ? 'Input\n' + example.input + '\nOutput\n' + example.output + '\n' + example.explanation : undefined, coding };
	}
	if (standaloneRules[subject.id]) return { title: 'Rules', rules:standaloneRules[subject.id], coding };
	return null;
}
