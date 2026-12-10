import { bankTopicId } from './bank-topics';
import { foundationChecks, writtenBank, writtenForLesson, type CourseWrittenExercise } from './course.server';
import { paperCoverage } from './coverage';
import type { ExamPartCoverage } from './coverage-types';
import { writtenDifficulty, type Difficulty } from './difficulty';
import { findQuestion, questionTrack } from './index';
import { skillById } from './skills';
import { courseLessons } from './topics';
import type { Track } from './types';
import { originalFollowups } from './text-context/original.server';
import { writtenPaperYear } from '../tutor/written-location';

interface TextIndexRow {
	id: string;
	title: string;
	prompt: string;
	detail?: string;
	difficulty?: Difficulty;
	track?: Track;
	skillIds: string[];
}

function topicsForQuestions(ids: readonly string[]) {
	return ids.flatMap((id) => {
		const topic = bankTopicId(id);
		const course = courseLessons.filter((lesson) => skillById(lesson.id) && lesson.exercises.includes(id));
		return [...(topic ? [topic] : []), ...course.map((lesson) => lesson.id)];
	});
}

const writtenParts = new Map<string, { track: Track; part: ExamPartCoverage; codingIds: string[] }>();
for (const { year, track, parts } of paperCoverage) {
	const codingIds = parts.filter((part) => part.kind === 'code').flatMap(({ practiceIds }) => practiceIds);
	for (const part of parts) {
		if (part.kind === 'written') writtenParts.set(`${year}-q${track}${part.part}`, { track, part, codingIds });
	}
}

function indexRow(exercise: CourseWrittenExercise, foundation?: string): TextIndexRow {
	const source = writtenParts.get(exercise.id);
	const track = source?.track ?? (foundation ? skillById(foundation)?.track : undefined);
	const topicMatches = source ? courseLessons.filter((lesson) =>
		skillById(lesson.id)?.track === track && lesson.written.test(exercise.skill)
	).map((lesson) => lesson.id) : [];
	const related = [...topicsForQuestions(source?.part.practiceIds ?? []), ...topicMatches];
	const fallback = related.length ? related : topicsForQuestions(source?.codingIds ?? []);
	const skillIds = foundation ? [foundation] : [...new Set(fallback)];
	return {
		id: exercise.id, title: exercise.skill.replace(/\.$/, ''), prompt: exercise.prompt,
		detail: exercise.paperPart, difficulty: writtenDifficulty(exercise.id), track, skillIds
	};
}

const originals = originalFollowups.map(({ id, title, prompt, questionIds }) => {
	const question = findQuestion(questionIds[0]);
	const row: TextIndexRow = {
		id, title, prompt, difficulty: writtenDifficulty(id),
		track: question && questionTrack(question), skillIds: [...new Set(topicsForQuestions(questionIds))]
	};
	return { questionIds, row };
});
const foundations = Object.entries(foundationChecks).flatMap(([topic, checks]) => checks.map((check) => indexRow(check, topic)));
const adapted = writtenBank.map((exercise) => indexRow(exercise));
const byId = new Map([...foundations, ...adapted].map((row) => [row.id, row]));
const allText = [
	...foundations,
	...originals.map(({ row }) => row),
	...adapted
];

export function curriculumText(topic: string | null, status: { activePaper: { year:number } | null; paperStatusUnavailable:boolean }) {
	const lesson = courseLessons.find((l) => l.id === topic) ?? courseLessons[0];
	const allowed = (row: TextIndexRow) => {
		const year = writtenPaperYear(row.id);
		return !year || (!status.paperStatusUnavailable && status.activePaper?.year !== year);
	};
	const exercises = writtenForLesson(lesson);
	const selection = [
		...exercises.slice(0,1).flatMap(({ id }) => byId.get(id) ?? []),
		...originals.filter(({ questionIds, row }) => row.skillIds.includes(lesson.id) ||
			questionIds.some((id) => lesson.exercises.includes(id))).map(({ row }) => row),
		...exercises.slice(1).flatMap(({ id }) => byId.get(id) ?? [])
	];
	return {
		textRows: allText.filter(allowed),
		lessonText: selection.filter(allowed).slice(0,lesson.exercises.length ? 3 : 6)
	};
}
