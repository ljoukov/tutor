export interface Technique {
	id: string;
	skill: string;
	title: string;
	recognise: string;
	method: string;
	example: string;
	check: string;
	answer: string;
	/** Smaller exercises that isolate one step of this method. */
	foundations?: string[];
	practice: string[];
	/** Exam year and part letters within this question, for example [2025, 'ac']. */
	papers: [number, string][];
}
