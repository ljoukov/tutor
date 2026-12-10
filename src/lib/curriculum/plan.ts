import plan from './paper-plan.json';
import { paperReference } from './papers';
import type { PaperReference, StudyDay, Track } from './types';

const dayTitles = [
	'Standard input and output', 'Adjacent rules and circular lists', 'Digit blocks and ordered choices',
	'Rounding, movement and queues', 'Modular rules and shortest paths', 'Greedy sums and state search',
	'Number notation and grid regions', 'String rewrites and graph walks', 'Mirrored digits and BFS',
	'Recursion, parsing and counts', 'From a small case to full bounds', 'Nested indices and ranked choices',
	'Ties, ownership and partial solutions', 'Written reasoning and suffix counts', '2025 Round One mock',
	'Mark and repair the 2025 mock', 'Shared edges and ranked preferences', 'Fractions, shapes and word ranks',
	'2026 Round One mock', 'Mark and repair the 2026 mock'
];

const phases = [
	{ title: 'Learn the contest format', timing: '25 min for Q1, 35 min for Q2 and 30 min for Q3.' },
	{ title: 'Turn rules into working models', timing: '25 min for Q1, 45 min for Q2 and 45 min for Q3.' },
	{ title: 'Build partial solutions and sit a paper', timing: '25 min for Q1, 45 min for Q2 and 45 min for Q3.' },
	{ title: 'Repair and rehearse', timing: '25 min for Q1, 45 min for Q2 and 45 min for Q3.' }
];

const strings = 'strings-digits';
const arithmetic = 'integer-arithmetic';
const simulation = 'state-simulation';
const parsing = 'parsing';
const graphs = 'grid-graphs';
const search = 'enumeration-search';
const dp = 'dynamic-programming';
const ranking = 'greedy-ranking';

const dailyUnits = [
	[strings, simulation, search],
	[strings, simulation, search],
	[strings, simulation, search],
	[arithmetic, simulation, graphs],
	[arithmetic, simulation, graphs],
	[arithmetic, simulation, graphs],
	[arithmetic, graphs, graphs],
	[strings, simulation, graphs],
	[strings, simulation, graphs],
	[strings, parsing, dp],
	[strings, parsing, ranking],
	[strings, parsing, ranking],
	[strings, simulation, ranking],
	[strings, simulation, ranking],
	[strings, graphs, search],
	[strings, graphs, search],
	[arithmetic, simulation, ranking],
	[arithmetic, search, ranking],
	[arithmetic, simulation, dp],
	[arithmetic, simulation, dp]
];

const nativeExercises: Partial<Record<string, string>> = {
	'CSES 1069 · Repetitions': 'longest-run',
	'2017 1(a) · Coloured Triangles': 'adjacent-colours',
	'2024 1(a) · Integer Strings': 'sequence-digit',
	'2018 1(a) · Debt Repayment': 'repayment-rounding',
	'2022 1(a,b) · Decrypt': 'letter-recurrence',
	'2023 1(a,b) · Zeckendorf Representation': 'fibonacci-sum',
	'2023 3(a) · Dreaming Spires': 'tray-transfers',
	'Roman shelf labels': 'bank-roman-label',
	'2020 1(a) · Roman Look-and-Say': 'roman-run-counts',
	'2019 1(a) · Palindromic Numbers': 'next-mirror',
	'2024 2(a) · Parsing Lists foundations': 'bank-list-composition',
	'2024 2(a) · Parsing Lists': 'bank-list-expression',
	'2022 2(a) · Game of Drones': 'hex-edge-rounds',
	'2022 3(a,b) · Parking': 'first-parking-list',
	'2016 1(a) · Promenade Fractions': 'fraction-walk',
	'2023 2(a) · Pentominoes': 'joined-tiles',
	'2024 3(a,b) · Word Game': 'word-rank',
	'2024 3(a,c) · Word Game': 'word-rank'
};

function assignmentReference(assignment: (typeof plan)[number][number]): PaperReference {
	const match = /^(\d{4}) (?:Q)?([123])/.exec(assignment.title);
	if (!match) return { label: assignment.title, url: assignment.url };
	const reference = paperReference(Number(match[1]), `Q${match[2]}`);
	// From a mock, the marks link belongs to the subsequent review day.
	return { label: assignment.title, url: assignment.url, year: reference.year, question: reference.question };
}

export const studyDays: StudyDay[] = plan.map((dayAssignments, index) => {
	const day = index + 1;
	const phase = phases[Math.floor(index / 5)];
	const kind = day === 15 || day === 19 ? 'mock' : day === 16 || day === 20 ? 'review' : 'practice';
	const assignments = dayAssignments.map((assignment, slot) => ({
		...assignment,
		track: (slot + 1) as Track,
		questionId: nativeExercises[assignment.title]
	}));

	return {
		day,
		title: dayTitles[index],
		phase: phase.title,
		kind,
		description: kind === 'mock' ? 'Sit the full paper in one 180-minute session. Save your initial answers for the review day.' :
			kind === 'review' ? 'Mark your saved attempt with the official scheme, then repair and retest the gaps.' : phase.timing,
		unitIds: [...new Set(dailyUnits[index])],
		questionIds: assignments.flatMap((assignment) => assignment.questionId ? [assignment.questionId] : []),
		sourceRefs: dayAssignments.map(assignmentReference),
		tasks: assignments.map((assignment) => assignment.description),
		assignments
	};
});
