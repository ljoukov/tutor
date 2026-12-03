import { foundationChecks, writtenBank, writtenForLesson, type CourseWrittenExercise } from './course.server';
import { courseLessons } from './topics';
import { originalFollowups } from './text-context/original.server';
import { writtenPaperYear } from '../tutor/written-location';

interface TextIndexRow { id: string; title: string; prompt: string; detail?: string }
function indexRow(exercise: CourseWrittenExercise): TextIndexRow {
	return { id:exercise.id, title:exercise.skill.replace(/\.$/, ''), prompt:exercise.prompt, detail:exercise.paperPart ? 'Practice · ' + exercise.paperPart : undefined };
}
const originals = originalFollowups.map(({ id, title, prompt, questionIds }) => ({ id, title, prompt, questionIds }));
const allText = [
	...Object.values(foundationChecks).flat().map(indexRow),
	...originals.map(({ id, title, prompt }) => ({ id, title, prompt })),
	...writtenBank.map(indexRow)
];

export function curriculumText(topic: string | null, status: { activePaper: { year:number } | null; paperStatusUnavailable:boolean }) {
	const lesson = courseLessons.find((l) => l.id === topic) ?? courseLessons[0];
	const allowed = (row: TextIndexRow) => {
		const year = writtenPaperYear(row.id);
		return !year || (!status.paperStatusUnavailable && status.activePaper?.year !== year);
	};
	const exercises = writtenForLesson(lesson);
	const selection = [
		...exercises.slice(0,1).map(indexRow),
		...originals.filter((item) => item.questionIds.some((id) => lesson.exercises.includes(id))).map(({ id,title,prompt }) => ({ id,title,prompt })),
		...exercises.slice(1).map(indexRow)
	];
	return {
		textRows: allText.filter(allowed),
		lessonText: selection.filter(allowed).slice(0,lesson.exercises.length ? 3 : 6)
	};
}
