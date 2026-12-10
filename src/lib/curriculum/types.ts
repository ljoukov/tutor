export type Track = 1 | 2 | 3;

export interface PaperReference {
	label: string;
	url: string;
	question?: string;
	answerUrl?: string;
	year?: number;
}

export interface OfficialPaper {
	year: number;
	url: string;
	questions: { number: Track; title: string; skill: string; showTitle?: false }[];
}

export interface CurriculumUnit {
	id: string;
	track: Track;
	title: string;
	description: string;
	objectives: string[];
	sourceRefs: PaperReference[];
}

export interface PracticeExample {
	input: string;
	output: string;
	explanation?: string;
}

export interface AdaptiveExercise {
	skillId: string;
	role: 'prerequisite' | 'check' | 'application' | 'transfer';
	context: string;
	repairFor?: readonly string[];
}

export interface PracticeQuestion {
	id: string;
	unitId: string;
	title: string;
	/** The task and its rules. Use the input and output fields for the wire format. */
	prompt: string;
	input: string;
	output: string;
	constraints?: string;
	marks: number;
	skill: string;
	/** Position in the practice sequence; display ratings live in difficulty.ts. */
	difficulty: 'Core' | 'Stretch';
	hints: string[];
	rubric: string[];
	sourceRefs: PaperReference[];
	examples: PracticeExample[];
	tests: { input: string; output: string }[];
	adaptive?: AdaptiveExercise;
	figure?: { kind: 'table'; caption: string; columns: string[]; rows: string[][] };
}

export interface StudyAssignment {
	track: Track;
	title: string;
	description: string;
	url: string;
	questionId?: string;
}

export interface StudyDay {
	day: number;
	title: string;
	phase: string;
	kind: 'practice' | 'mock' | 'review';
	description: string;
	unitIds: string[];
	questionIds: string[];
	sourceRefs: PaperReference[];
	tasks: string[];
	assignments: StudyAssignment[];
}

export interface PracticeDrill {
	id: number;
	track: Track;
	unitId: string;
	topic: string;
	title: string;
	url: string;
	difficulty: 'Easy' | 'Medium' | 'Hard';
	check: string;
}
