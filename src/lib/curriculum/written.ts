import { foundationChecks, writtenBank } from './course.server';
import { paperCoverage } from './coverage';
import { paperReference } from './papers';
import { early } from './official-written/early.server';
import { middle } from './official-written/middle.server';
import { recent } from './official-written/recent.server';
import { originalFollowups } from './text-context/original.server';

export interface WrittenSubject {
	id: string;
	kind: 'practice' | 'paper';
	title: string;
	skill: string;
	prompt: string;
	answer: string;
	source: string;
	marks?: number;
	relatedId?: string;
	relatedLabel?: string;
}

const practice = new Map([...Object.values(foundationChecks).flat(), ...writtenBank].map((exercise) => [exercise.id, exercise]));
const originals = new Map(originalFollowups.map((item) => [item.id, item]));
const official = new Map<string, WrittenSubject>();
const summaries = { ...early, ...middle, ...recent };
for (const { year, track, parts } of paperCoverage) {
	for (const part of parts) {
		if (part.kind !== 'written') continue;
		const practiceId = `${year}-q${track}${part.part}`;
		const summary = summaries[practiceId];
		if (!summary) throw new Error(`Missing official written question: ${practiceId}`);
		const label = `Q${track}(${part.part})`;
		const ref = paperReference(year, label);
		const id = 'paper-' + practiceId;
		official.set(id, {
			id, kind: 'paper', title: ref.label, skill: part.skill, source: ref.url,
			marks: part.marks, prompt: summary[0], answer: summary[1],
			relatedId: practice.has(practiceId) ? practiceId : undefined,
			relatedLabel: practice.has(practiceId) ? 'Related text problem' : undefined
		});
	}
}

export function findWrittenSubject(id: string | null | undefined): WrittenSubject | undefined {
	if (!id) return undefined;
	const original = originals.get(id);
	if (original) return {
		id, kind:'practice', title:original.title, skill:original.title, prompt:original.prompt, answer:original.answer,
		source:'/practice/' + original.questionIds[0]
	};
	const paper = official.get(id);
	if (paper) return paper;
	const exercise = practice.get(id);
	if (!exercise) return undefined;
	const reference = official.get('paper-' + exercise.id);
	return {
		...exercise, title: exercise.skill, kind: 'practice',
		relatedId: reference?.id, relatedLabel: reference?.title
	};
}

export function writtenSubjects() {
	return [...new Set([...originals.keys(), ...official.keys(), ...practice.keys()])]
		.flatMap((id) => findWrittenSubject(id) ?? []);
}
