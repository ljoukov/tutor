import { findQuestion, questions } from './index';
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

export interface TextProblemLink { id: string; title: string; skill: string; marks?: number }
export interface TextProblemContext {
	title: string;
	rules?: string;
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
// A runnable extension for this specific written part takes precedence over
// exercises that practise the original programming question.
for (const { id, sourceRefs } of questions) {
	for (const source of sourceRefs) {
		const match = /^Q([123])\(([b-f])\)$/.exec(source.question ?? '');
		if (source.year && match) associate(id, 'paper-' + source.year + '-q' + match[1] + match[2]);
	}
}
for (const { year, track, parts } of paperCoverage) {
	const code = parts.find((p) => p.kind === 'code');
	const related = code?.practiceIds ?? [];
	const direct = related.filter((id) => findQuestion(id)?.sourceRefs.some((ref) =>
		ref.year === year && ref.question === `Q${track}(a)`));
	for (const part of parts.filter((p) => p.kind === 'written')) {
		const id = year + '-q' + track + part.part;
		for (const questionId of part.practiceIds) associate(questionId,id);
		for (const questionId of new Set([...direct, ...related])) associate(questionId,'paper-' + id);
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
	return coding ? { title: coding.title, coding } : null;
}
